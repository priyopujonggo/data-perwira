import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// scrypt bawaan Node: tanpa dependensi tambahan. Parameter ikut OWASP (N=2^17 terlalu berat untuk server kecil; 2^15 cukup).
const N = 2 ** 15,
	R = 8,
	P = 1,
	PANJANG = 64;
const MAKS_MEMORI = 128 * N * R * 2;

function turunkan(sandi: string, garam: Buffer, n: number, r: number, p: number): Promise<Buffer> {
	return new Promise((selesai, gagal) =>
		scrypt(
			sandi.normalize('NFKC'),
			garam,
			PANJANG,
			{ N: n, r, p, maxmem: Math.max(MAKS_MEMORI, 128 * n * r * 2) },
			(err, kunci) => (err ? gagal(err) : selesai(kunci))
		)
	);
}

export async function hashSandi(sandi: string): Promise<string> {
	const garam = randomBytes(16);
	const h = await turunkan(sandi, garam, N, R, P);
	return `scrypt$${N}$${R}$${P}$${garam.toString('base64')}$${h.toString('base64')}`;
}

export async function cekSandi(sandi: string, tersimpan: string): Promise<boolean> {
	const [skema, n, r, p, garam, hash] = tersimpan.split('$');
	if (skema !== 'scrypt' || !garam || !hash) return false;
	const dihitung = await turunkan(sandi, Buffer.from(garam, 'base64'), +n, +r, +p);
	const asli = Buffer.from(hash, 'base64');
	return dihitung.length === asli.length && timingSafeEqual(dihitung, asli);
}

/** Hash tiruan untuk menyamakan waktu respons saat email tidak ada (cegah penebakan email lewat waktu). */
let tiruan: Promise<string> | undefined;
export async function cekSandiTiruan(sandi: string): Promise<false> {
	tiruan ??= hashSandi('tiruan-' + randomBytes(8).toString('hex'));
	await cekSandi(sandi, await tiruan);
	return false;
}

export function validasiSandi(sandi: string, email: string): string | null {
	if (sandi.length < 10) return 'Sandi minimal 10 karakter.';
	if (sandi.length > 128) return 'Sandi maksimal 128 karakter.';
	if (sandi.toLowerCase() === email.toLowerCase()) return 'Sandi tidak boleh sama dengan email.';
	if (/^(.)\1+$/.test(sandi)) return 'Sandi terlalu mudah ditebak.';
	return null;
}
