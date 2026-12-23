/**
 * Uji asap untuk lapisan database memakai PGlite (Postgres sungguhan di dalam proses, tanpa server).
 * Tidak menyentuh database kamu. Jalankan: bun run db:uji
 */
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { count } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import {
	INDIKATOR_PENDUDUK,
	type BerkasIndikator,
	type BerkasPeta,
	daftarIndikatorTambahan,
	eksporBerkasLengkap,
	eksporIndikator,
	imporIndikator,
	imporWilayah
} from '../src/lib/server/db/impor';
import type { Db } from '../src/lib/server/db/klien';
import * as schema from '../src/lib/server/db/schema';

const baca = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;
const peta = baca<BerkasPeta>('src/lib/data/peta.json');
const asli = baca<BerkasIndikator>('src/lib/data/penduduk.json');
const teksAsli = readFileSync('src/lib/data/penduduk.json', 'utf8');

const klien = new PGlite();
const db = drizzle(klien, { schema }) as unknown as Db;
await migrate(drizzle(klien, { schema }), { migrationsFolder: 'drizzle' });

let gagal = 0;
const cek = (nama: string, ok: boolean, rinci = '') => {
	console.log(`${ok ? '✓' : '✗'} ${nama}${ok ? '' : ' — ' + rinci}`);
	if (!ok) gagal++;
};
const salin = <T>(x: T) => JSON.parse(JSON.stringify(x)) as T;
const gagalDengan = async (fn: () => Promise<unknown>, pola: RegExp) => {
	try {
		await fn();
		return false;
	} catch (e) {
		return pola.test(e instanceof Error ? e.message : String(e));
	}
};
const hitungNilai = async () => (await db.select({ n: count() }).from(schema.nilai))[0].n;

cek(
	'imporIndikator menolak bila wilayah kosong',
	await gagalDengan(() => imporIndikator(db, INDIKATOR_PENDUDUK, asli), /wilayah kosong/)
);

const nW = await imporWilayah(db, peta);
cek('imporWilayah: 1 kabupaten + 18 kecamatan', nW === 19, String(nW));

const r1 = await imporIndikator(db, INDIKATOR_PENDUDUK, asli);
cek(
	'impor pertama: 18 baris baru',
	r1.baru === 18 && r1.berubah === 0 && r1.tetap === 0,
	JSON.stringify(r1)
);

const r2 = await imporIndikator(db, INDIKATOR_PENDUDUK, asli);
cek(
	'impor ulang idempoten: 18 tetap',
	r2.tetap === 18 && r2.baru === 0 && r2.berubah === 0,
	JSON.stringify(r2)
);

const teks = JSON.stringify(await eksporIndikator(db, 'penduduk'), null, '\t') + '\n';
cek('ekspor sama persis dengan penduduk.json', teks === teksAsli);

const ubah = salin(asli);
const kode0 = Object.keys(ubah.data['2010'])[0];
ubah.data['2010'][kode0] += 1;
const r3 = await imporIndikator(db, INDIKATOR_PENDUDUK, ubah);
cek('satu nilai berubah terdeteksi', r3.berubah === 1 && r3.tetap === 17, JSON.stringify(r3));
await imporIndikator(db, INDIKATOR_PENDUDUK, asli);

const kurang = salin(asli);
delete kurang.data['2010'][kode0];
const sebelum = await hitungNilai();
cek(
	'tahun kurang satu kecamatan ditolak',
	await gagalDengan(() => imporIndikator(db, INDIKATOR_PENDUDUK, kurang), /tidak cocok/)
);
cek('...dan tidak ada yang tertulis', (await hitungNilai()) === sebelum);

const dua = salin(asli);
dua.sumber['2020'] = 'BPS, Sensus Penduduk 2020';
dua.data['2020'] = Object.fromEntries(
	Object.entries(asli.data['2010']).map(([k, v]) => [k, v + 1000])
);
await imporIndikator(db, INDIKATOR_PENDUDUK, dua);
const e2 = await eksporIndikator(db, 'penduduk');
cek(
	'dua tahun: ekspor memuat 2010 dan 2020 berurutan',
	Object.keys(e2.data).join() === '2010,2020' && e2.sumber['2020'] === 'BPS, Sensus Penduduk 2020'
);

const rusak = salin(asli);
rusak.data['2010'][kode0] = -5;
cek(
	'nilai negatif ditolak',
	await gagalDengan(() => imporIndikator(db, INDIKATOR_PENDUDUK, rusak), /tidak valid/)
);

const tanpaSumber = salin(dua);
tanpaSumber.sumber = { '2010': asli.sumber['2010'] };
cek(
	'tahun tanpa sumber ditolak',
	await gagalDengan(() => imporIndikator(db, INDIKATOR_PENDUDUK, tanpaSumber), /sumber tidak diisi/)
);

const log = await db.select({ n: count() }).from(schema.imporLog);
cek('impor_log mencatat tiap impor berhasil (5)', log[0].n === 5, String(log[0].n));

// Indikator tambahan (mis. pendidikan), nilai berkoma, dan ekspor lengkap dengan metadata
const def = {
	kode: 'sd_uji',
	nama: 'Siswa SD (uji)',
	satuan: 'siswa',
	topik: 'pendidikan',
	bpsVar: 169
};
const kodeKec = Object.keys(asli.data['2010']);
const tambahan: BerkasIndikator = {
	sumber: { '2024': 'BPS uji' },
	data: { '2024': Object.fromEntries(kodeKec.map((k, i) => [k, i + 0.5])) }
};
const rt = await imporIndikator(db, def, tambahan);
cek('indikator tambahan: 18 baru', rt.baru === 18, JSON.stringify(rt));
cek(
	'daftar indikator tambahan = [sd_uji]',
	(await daftarIndikatorTambahan(db)).join() === 'sd_uji'
);
const lengkap = await eksporBerkasLengkap(db, 'sd_uji');
cek(
	'ekspor lengkap memuat metadata dan nilai berkoma',
	lengkap.meta.nama === def.nama &&
		lengkap.meta.bpsVar === 169 &&
		lengkap.data['2024'][kodeKec[0]] === 0.5
);
const eksporPenduduk = await eksporIndikator(db, 'penduduk');
cek('indikator tambahan tidak mengubah penduduk', '2010' in eksporPenduduk.data);

await klien.close();
console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji lolos.');
process.exitCode = gagal ? 1 : 0;
