/**
 * Uji lapisan auth memakai PGlite (tanpa server, tanpa akun Google/GitHub). Jalankan: bun run auth:uji
 * Mencakup sandi, sesi, daftar manual, penautan OAuth (termasuk pencegahan pembajakan akun), peran admin,
 * dan alur PKCE/token/profil dengan fetch palsu.
 */
import { createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { daftarAdmin, daftarManual, masukManual, masukOauth } from '../src/lib/server/auth/akun';
import { dalamBatas } from '../src/lib/server/auth/batas';
import {
	ambilProfil,
	amankanTujuan,
	buatTantangan,
	tukarKode,
	urlMasuk
} from '../src/lib/server/auth/oauth';
import { cekSandi, hashSandi, validasiSandi } from '../src/lib/server/auth/sandi';
import { adalahStatus, validasiLaporan } from '../src/lib/laporan';
import { buatSesi, cariSesi, hapusSemuaSesi, hapusSesi } from '../src/lib/server/auth/sesi';
import type { Db } from '../src/lib/server/db/klien';
import * as schema from '../src/lib/server/db/schema';

const klien = new PGlite();
await migrate(drizzle(klien, { schema }), { migrationsFolder: 'drizzle' });
const db = drizzle(klien, { schema }) as unknown as Db;

let gagal = 0;
const cek = (nama: string, ok: boolean, rinci = '') => {
	console.log(`${ok ? '✓' : '✗'} ${nama}${ok ? '' : ' — ' + rinci}`);
	if (!ok) gagal++;
};

// ── sandi
const h = await hashSandi('sandi-rahasia-1');
cek(
	'hash scrypt berformat dan tidak memuat sandi',
	h.startsWith('scrypt$') && !h.includes('rahasia')
);
cek('sandi benar lolos', await cekSandi('sandi-rahasia-1', h));
cek('sandi salah ditolak', !(await cekSandi('sandi-rahasia-2', h)));
cek('hash rusak ditolak tanpa error', !(await cekSandi('x', 'bukan-hash')));
cek('dua hash sandi sama berbeda (garam acak)', h !== (await hashSandi('sandi-rahasia-1')));
cek('sandi pendek ditolak', validasiSandi('pendek', 'a@b.id') !== null);
cek('sandi = email ditolak', validasiSandi('pengguna@contoh.id', 'pengguna@contoh.id') !== null);

// ── daftar & masuk manual
const d1 = await daftarManual(db, {
	nama: '  Budi  Santoso ',
	email: ' Budi@Contoh.ID ',
	sandi: 'sandi-rahasia-1'
});
cek(
	'daftar manual berhasil, email dinormalisasi',
	d1.ok && d1.data.email === 'budi@contoh.id' && d1.data.nama === 'Budi Santoso'
);
cek(
	'daftar manual: peran pengguna, belum terverifikasi',
	d1.ok && d1.data.peran === 'pengguna' && !d1.data.emailTerverifikasi
);
const d2 = await daftarManual(db, {
	nama: 'Lain',
	email: 'BUDI@contoh.id',
	sandi: 'sandi-rahasia-9'
});
cek('email ganda (beda huruf besar) ditolak', !d2.ok);
cek(
	'email tidak valid ditolak',
	!(await daftarManual(db, { nama: 'X Y', email: 'bukan-email', sandi: 'sandi-rahasia-1' })).ok
);
const [serentak1, serentak2] = await Promise.all([
	daftarManual(db, { nama: 'Ani', email: 'ani@contoh.id', sandi: 'sandi-rahasia-1' }),
	daftarManual(db, { nama: 'Ani', email: 'ani@contoh.id', sandi: 'sandi-rahasia-1' })
]);
cek(
	'pendaftaran serentak: hanya satu yang jadi',
	[serentak1, serentak2].filter((x) => x.ok).length === 1
);
cek(
	'masuk manual benar',
	(await masukManual(db, 'BUDI@contoh.id', 'sandi-rahasia-1'))?.id === (d1.ok ? d1.data.id : '')
);
cek(
	'masuk manual sandi salah → null',
	(await masukManual(db, 'budi@contoh.id', 'salah-salah-1')) === null
);
cek(
	'masuk manual email tak ada → null',
	(await masukManual(db, 'tidak@ada.id', 'sandi-rahasia-1')) === null
);

// ── sesi
const budi = d1.ok ? d1.data : null!;
const { token, kedaluwarsa } = await buatSesi(db, budi.id);
const [baris] = await db.select().from(schema.sesi);
cek(
	'token di DB disimpan sebagai hash, bukan mentah',
	baris.id !== token && baris.id === createHash('sha256').update(token).digest('hex')
);
cek(
	'cariSesi menemukan pengguna',
	(await cariSesi(db, token))?.pengguna.email === 'budi@contoh.id'
);
cek('token ngawur → null', (await cariSesi(db, 'ngawur')) === null);
const nanti = new Date(kedaluwarsa.getTime() + 1000);
cek(
	'sesi kedaluwarsa → null dan terhapus',
	(await cariSesi(db, token, nanti)) === null && (await db.select().from(schema.sesi)).length === 0
);
const s2 = await buatSesi(db, budi.id);
const lewatSeparuh = new Date(Date.now() + 20 * 86_400_000);
const diperpanjang = await cariSesi(db, s2.token, lewatSeparuh);
cek(
	'sesi diperpanjang setelah lewat separuh umur',
	diperpanjang?.diperpanjang != null && diperpanjang.diperpanjang > lewatSeparuh
);
await hapusSesi(db, s2.token);
cek('hapusSesi (logout)', (await cariSesi(db, s2.token)) === null);
const s3 = await buatSesi(db, budi.id);
const s4 = await buatSesi(db, budi.id);
await hapusSemuaSesi(db, budi.id);
cek('logout semua perangkat', !(await cariSesi(db, s3.token)) && !(await cariSesi(db, s4.token)));

// ── OAuth: akun baru, admin, penautan
const admin = daftarAdmin(' Pemilik@Contoh.id , lain@contoh.id ');
cek('daftarAdmin menormalisasi', admin.join() === 'pemilik@contoh.id,lain@contoh.id');
const profilPemilik = {
	provider: 'google',
	idProvider: 'g-1',
	email: 'Pemilik@contoh.id',
	emailTerverifikasi: true,
	nama: 'Pemilik',
	avatar: 'http://a/b.png'
};
const o1 = await masukOauth(db, profilPemilik, admin);
cek(
	'OAuth akun baru: terverifikasi, tanpa sandi',
	o1.ok && o1.data.emailTerverifikasi && o1.data.sandiHash === null
);
cek('OAuth email di ADMIN_EMAIL → admin', o1.ok && o1.data.peran === 'admin');
const o2 = await masukOauth(db, profilPemilik, admin);
cek('OAuth kedua kali → akun yang sama', o2.ok && o1.ok && o2.data.id === o1.data.id);
cek(
	'OAuth email tidak terverifikasi ditolak',
	!(
		await masukOauth(
			db,
			{ ...profilPemilik, idProvider: 'g-2', email: 'x@y.id', emailTerverifikasi: false },
			admin
		)
	).ok
);
cek(
	'OAuth tanpa email ditolak',
	!(await masukOauth(db, { ...profilPemilik, idProvider: 'g-3', email: null }, admin)).ok
);
const o3 = await masukOauth(
	db,
	{ ...profilPemilik, provider: 'github', idProvider: 'gh-9' },
	admin
);
cek(
	'GitHub dengan email sama menaut ke akun yang sama',
	o3.ok && o1.ok && o3.data.id === o1.data.id
);
const tautan = await db
	.select()
	.from(schema.akunOauth)
	.where(eq(schema.akunOauth.penggunaId, o1.ok ? o1.data.id : ''));
cek('dua tautan provider tersimpan', tautan.length === 2);
const biasa = await masukOauth(
	db,
	{
		provider: 'github',
		idProvider: 'gh-5',
		email: 'warga@contoh.id',
		emailTerverifikasi: true,
		nama: 'Warga',
		avatar: null
	},
	admin
);
cek('email di luar ADMIN_EMAIL → pengguna biasa', biasa.ok && biasa.data.peran === 'pengguna');

// ── pencegahan pembajakan: daftar manual dengan email korban dulu, korban lalu login Google
const penyerang = await daftarManual(db, {
	nama: 'Penyerang',
	email: 'korban@contoh.id',
	sandi: 'sandi-penyerang-1'
});
const sesiPenyerang = penyerang.ok ? await buatSesi(db, penyerang.data.id) : null!;
const korban = await masukOauth(
	db,
	{
		provider: 'google',
		idProvider: 'g-korban',
		email: 'korban@contoh.id',
		emailTerverifikasi: true,
		nama: 'Korban',
		avatar: null
	},
	admin
);
cek(
	'korban masuk ke akun yang sama',
	korban.ok && penyerang.ok && korban.data.id === penyerang.data.id
);
cek(
	'sandi penyerang dihapus setelah penautan',
	korban.ok && korban.data.sandiHash === null && korban.data.emailTerverifikasi
);
cek(
	'masuk dengan sandi penyerang kini gagal',
	(await masukManual(db, 'korban@contoh.id', 'sandi-penyerang-1')) === null
);
cek('sesi lama penyerang dicabut', (await cariSesi(db, sesiPenyerang.token)) === null);

// ── admin tidak bisa didapat lewat daftar manual
const palsu = await daftarManual(db, {
	nama: 'Palsu',
	email: 'lain@contoh.id',
	sandi: 'sandi-rahasia-1'
});
cek(
	'daftar manual dengan email admin tetap pengguna biasa',
	palsu.ok && palsu.data.peran === 'pengguna'
);
const asli = await masukOauth(
	db,
	{
		provider: 'google',
		idProvider: 'g-lain',
		email: 'lain@contoh.id',
		emailTerverifikasi: true,
		nama: 'Lain',
		avatar: null
	},
	admin
);
cek(
	'pemilik email admin yang login OAuth → admin, sandi palsu hilang',
	asli.ok && asli.data.peran === 'admin' && asli.data.sandiHash === null
);

// ── pembatas laju & redirect
const t0 = 1_000_000;
const hasil = Array.from({ length: 10 }, (_, i) => dalamBatas('k', 8, 60_000, t0 + i));
cek(
	'pembatas: 8 pertama lolos, sisanya ditolak',
	hasil.slice(0, 8).every(Boolean) && !hasil[8] && !hasil[9]
);
cek('pembatas: reset setelah jendela', dalamBatas('k', 8, 60_000, t0 + 61_000));
cek(
	'amankanTujuan menolak URL luar',
	amankanTujuan('//jahat.com') === '/akun' &&
		amankanTujuan('https://jahat.com') === '/akun' &&
		amankanTujuan('/\\jahat') === '/akun'
);
cek('amankanTujuan menerima path internal', amankanTujuan('/admin?x=1') === '/admin?x=1');

// ── OAuth dengan fetch palsu (tanpa jaringan)
process.env.GOOGLE_CLIENT_ID = 'cid-google';
process.env.GOOGLE_CLIENT_SECRET = 'rahasia-google';
process.env.GITHUB_CLIENT_ID = 'cid-github';
process.env.GITHUB_CLIENT_SECRET = 'rahasia-github';
const { state, verifier, challenge } = buatTantangan();
cek(
	'PKCE: challenge = base64url(sha256(verifier))',
	challenge === createHash('sha256').update(verifier).digest('base64url')
);
const u = new URL(urlMasuk('google', 'http://localhost:5173', state, challenge));
cek(
	'URL Google memuat client_id, state, S256, redirect_uri',
	u.hostname === 'accounts.google.com' &&
		u.searchParams.get('client_id') === 'cid-google' &&
		u.searchParams.get('state') === state &&
		u.searchParams.get('code_challenge_method') === 'S256' &&
		u.searchParams.get('redirect_uri') === 'http://localhost:5173/auth/google/callback'
);
const ug = new URL(urlMasuk('github', 'http://localhost:5173', state, challenge));
cek(
	'URL GitHub meminta scope email',
	ug.hostname === 'github.com' && ug.searchParams.get('scope')!.includes('user:email')
);

const panggilan: { url: string; body?: string }[] = [];
const palsuFetch = ((url: string | URL | Request, init?: RequestInit) => {
	const alamat = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
	panggilan.push({
		url: alamat,
		body:
			init?.body instanceof URLSearchParams
				? init.body.toString()
				: typeof init?.body === 'string'
					? init.body
					: undefined
	});
	const balas = (o: unknown) => Promise.resolve(new Response(JSON.stringify(o), { status: 200 }));
	if (alamat.includes('oauth2.googleapis.com/token') || alamat.includes('login/oauth/access_token'))
		return balas({ access_token: 'tok' });
	if (alamat.includes('openidconnect'))
		return balas({
			sub: '123',
			email: 'a@b.id',
			email_verified: true,
			name: 'A B',
			picture: 'http://p'
		});
	if (alamat.endsWith('/user/emails'))
		return balas([
			{ email: 'tak-terverifikasi@x.id', primary: false, verified: false },
			{ email: 'utama@x.id', primary: true, verified: true }
		]);
	if (alamat.endsWith('/user'))
		return balas({ id: 77, login: 'budi', name: null, avatar_url: 'http://av' });
	return Promise.resolve(new Response('{}', { status: 404 }));
}) as typeof fetch;

const tk = await tukarKode('google', 'http://localhost:5173', 'kode-1', verifier, palsuFetch);
const kirim = new URLSearchParams(panggilan[0].body);
cek(
	'tukarKode mengirim code_verifier, secret, dan redirect_uri',
	tk === 'tok' &&
		kirim.get('code_verifier') === verifier &&
		kirim.get('client_secret') === 'rahasia-google' &&
		kirim.get('redirect_uri') === 'http://localhost:5173/auth/google/callback'
);
const pg = await ambilProfil('google', 'tok', palsuFetch);
cek(
	'profil Google dipetakan',
	pg.idProvider === '123' && pg.emailTerverifikasi && pg.nama === 'A B'
);
const pgh = await ambilProfil('github', 'tok', palsuFetch);
cek(
	'profil GitHub: email primer terverifikasi dari /user/emails',
	pgh.idProvider === '77' &&
		pgh.email === 'utama@x.id' &&
		pgh.emailTerverifikasi &&
		pgh.nama === 'budi'
);
const gagalToken = (() =>
	Promise.resolve(
		new Response(JSON.stringify({ error: 'bad_verification_code' }), { status: 200 })
	)) as typeof fetch;
let ditolak = false;
try {
	await tukarKode('github', 'http://x', 'k', verifier, gagalToken);
} catch {
	ditolak = true;
}
cek('token error dari penyedia melempar galat', ditolak);

await klien.close();

// --- laporan data keliru
{
	const ok = validasiLaporan({
		indikator: ' penduduk ',
		wilayah: '',
		tahun: '2022',
		pesan: '  Angka terlalu kecil dibanding BPS '
	});
	cek(
		'laporan valid dirapikan',
		ok.ok &&
			ok.data.indikator === 'penduduk' &&
			ok.data.wilayah === null &&
			ok.data.tahun === 2022 &&
			ok.data.pesan.startsWith('Angka')
	);
	cek(
		'laporan pesan pendek ditolak',
		!validasiLaporan({ indikator: '', wilayah: '', tahun: '', pesan: 'kurang' }).ok
	);
	cek(
		'laporan pesan >1000 ditolak',
		!validasiLaporan({ indikator: '', wilayah: '', tahun: '', pesan: 'x'.repeat(1001) }).ok
	);
	cek(
		'laporan tahun ngawur ditolak',
		!validasiLaporan({
			indikator: '',
			wilayah: '',
			tahun: '20x2',
			pesan: 'pesan yang cukup panjang'
		}).ok
	);
	cek('adalahStatus', adalahStatus('selesai') && !adalahStatus('hapus'));
}

console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji auth lolos');
process.exit(gagal ? 1 : 0);
