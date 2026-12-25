import { createHash, randomBytes } from 'node:crypto';
import { and, eq, lt } from 'drizzle-orm';
import type { Db } from '../db/klien';
import { pengguna, sesi } from '../db/schema';

export const NAMA_COOKIE = 'sesi';
export const UMUR_SESI_HARI = 30;
const HARI = 86_400_000;

export type PenggunaSesi = Pick<
	typeof pengguna.$inferSelect,
	'id' | 'email' | 'nama' | 'avatar' | 'peran' | 'emailTerverifikasi'
>;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function buatSesi(db: Db, penggunaId: string, sekarang = new Date()) {
	const token = randomBytes(32).toString('base64url');
	const kedaluwarsa = new Date(sekarang.getTime() + UMUR_SESI_HARI * HARI);
	await db.insert(sesi).values({ id: hashToken(token), penggunaId, kedaluwarsa });
	return { token, kedaluwarsa };
}

/** Pengguna untuk token ini, atau null bila tidak ada/kedaluwarsa. Memperpanjang sesi bila sudah lewat separuh umur. */
export async function cariSesi(
	db: Db,
	token: string,
	sekarang = new Date()
): Promise<{ pengguna: PenggunaSesi; diperpanjang: Date | null } | null> {
	const id = hashToken(token);
	const [baris] = await db
		.select({
			kedaluwarsa: sesi.kedaluwarsa,
			id: pengguna.id,
			email: pengguna.email,
			nama: pengguna.nama,
			avatar: pengguna.avatar,
			peran: pengguna.peran,
			emailTerverifikasi: pengguna.emailTerverifikasi
		})
		.from(sesi)
		.innerJoin(pengguna, eq(pengguna.id, sesi.penggunaId))
		.where(eq(sesi.id, id));
	if (!baris) return null;
	if (baris.kedaluwarsa <= sekarang) {
		await db.delete(sesi).where(eq(sesi.id, id));
		return null;
	}
	const { kedaluwarsa, ...p } = baris;
	let diperpanjang: Date | null = null;
	if (kedaluwarsa.getTime() - sekarang.getTime() < (UMUR_SESI_HARI * HARI) / 2) {
		diperpanjang = new Date(sekarang.getTime() + UMUR_SESI_HARI * HARI);
		await db.update(sesi).set({ kedaluwarsa: diperpanjang }).where(eq(sesi.id, id));
	}
	return { pengguna: p, diperpanjang };
}

export async function hapusSesi(db: Db, token: string) {
	await db.delete(sesi).where(eq(sesi.id, hashToken(token)));
}

export async function hapusSemuaSesi(db: Db, penggunaId: string) {
	await db.delete(sesi).where(eq(sesi.penggunaId, penggunaId));
}

export async function bersihkanKedaluwarsa(db: Db, sekarang = new Date()) {
	await db.delete(sesi).where(and(lt(sesi.kedaluwarsa, sekarang)));
}
