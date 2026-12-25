import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { Db } from '../db/klien';
import { akunOauth, pengguna, sesi } from '../db/schema';
import { cekSandi, cekSandiTiruan, hashSandi, validasiSandi } from './sandi';

export type Pengguna = typeof pengguna.$inferSelect;
export type Hasil<T> = { ok: true; data: T } | { ok: false; pesan: string };

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
export const normalisasiEmail = (e: string) => e.trim().toLowerCase();

/** Daftar email admin dari ADMIN_EMAIL (dipisah koma). */
export const daftarAdmin = (nilai: string | undefined): string[] =>
	(nilai ?? '').split(',').map(normalisasiEmail).filter(Boolean);

export async function daftarManual(
	db: Db,
	masuk: { nama: string; email: string; sandi: string }
): Promise<Hasil<Pengguna>> {
	const nama = masuk.nama.trim().replace(/\s+/g, ' ');
	const email = normalisasiEmail(masuk.email);
	if (nama.length < 2 || nama.length > 80) return { ok: false, pesan: 'Nama 2–80 karakter.' };
	if (!EMAIL.test(email)) return { ok: false, pesan: 'Format email tidak valid.' };
	const salah = validasiSandi(masuk.sandi, email);
	if (salah) return { ok: false, pesan: salah };

	const sandiHash = await hashSandi(masuk.sandi);
	// ON CONFLICT: dua pendaftaran serentak dengan email sama tidak boleh menghasilkan dua akun
	const [baru] = await db
		.insert(pengguna)
		.values({ id: randomUUID(), email, nama, sandiHash, peran: 'pengguna' })
		.onConflictDoNothing({ target: pengguna.email })
		.returning();
	if (!baru)
		return { ok: false, pesan: 'Email ini sudah terdaftar. Coba masuk, atau pakai Google/GitHub.' };
	return { ok: true, data: baru };
}

export async function masukManual(db: Db, email: string, sandi: string): Promise<Pengguna | null> {
	const [p] = await db
		.select()
		.from(pengguna)
		.where(eq(pengguna.email, normalisasiEmail(email)));
	const cocok = p?.sandiHash ? await cekSandi(sandi, p.sandiHash) : await cekSandiTiruan(sandi);
	if (!p || !cocok) return null;
	await db.update(pengguna).set({ terakhirMasuk: new Date() }).where(eq(pengguna.id, p.id));
	return p;
}

export interface ProfilOauth {
	provider: string;
	idProvider: string;
	email: string | null;
	emailTerverifikasi: boolean;
	nama: string;
	avatar: string | null;
}

/**
 * Masuk lewat OAuth: pakai akun yang sudah tertaut, tautkan ke akun dengan email yang sama,
 * atau buat akun baru. Email wajib terverifikasi di penyedia.
 *
 * Keamanan: bila akun yang ditautkan dibuat lewat daftar manual (email belum terverifikasi),
 * sandinya dihapus dan semua sesinya dicabut. Tanpa ini, orang lain bisa mendaftar dengan email korban
 * lebih dulu, lalu ikut masuk ke akun yang sama setelah korban login dengan Google/GitHub.
 */
export async function masukOauth(
	db: Db,
	profil: ProfilOauth,
	admin: string[]
): Promise<Hasil<Pengguna>> {
	const email = profil.email ? normalisasiEmail(profil.email) : null;
	if (!email || !profil.emailTerverifikasi) {
		return {
			ok: false,
			pesan:
				'Penyedia tidak memberi email yang terverifikasi. Verifikasi email di akun tersebut lalu coba lagi.'
		};
	}
	const jadiAdmin = admin.includes(email);

	return db.transaction(async (tx) => {
		const [tertaut] = await tx
			.select({ p: pengguna })
			.from(akunOauth)
			.innerJoin(pengguna, eq(pengguna.id, akunOauth.penggunaId))
			.where(
				and(eq(akunOauth.provider, profil.provider), eq(akunOauth.idProvider, profil.idProvider))
			);

		let p: Pengguna;
		if (tertaut) {
			p = tertaut.p;
		} else {
			const [ada] = await tx.select().from(pengguna).where(eq(pengguna.email, email));
			if (ada) {
				p = ada;
				await tx.insert(akunOauth).values({
					provider: profil.provider,
					idProvider: profil.idProvider,
					penggunaId: ada.id
				});
				if (!ada.emailTerverifikasi) {
					await tx.delete(sesi).where(eq(sesi.penggunaId, ada.id));
				}
			} else {
				[p] = await tx
					.insert(pengguna)
					.values({
						id: randomUUID(),
						email,
						nama: profil.nama,
						avatar: profil.avatar,
						emailTerverifikasi: true
					})
					.returning();
				await tx.insert(akunOauth).values({
					provider: profil.provider,
					idProvider: profil.idProvider,
					penggunaId: p.id
				});
			}
		}

		// Admin hanya dari email terverifikasi yang cocok dengan akun ini
		const sama = p.email === email;
		const [baru] = await tx
			.update(pengguna)
			.set({
				terakhirMasuk: new Date(),
				avatar: p.avatar ?? profil.avatar,
				...(sama && !p.emailTerverifikasi ? { emailTerverifikasi: true, sandiHash: null } : {}),
				...(sama && jadiAdmin ? { peran: 'admin' as const } : {})
			})
			.where(eq(pengguna.id, p.id))
			.returning();
		return { ok: true as const, data: baru };
	});
}

export async function akunTertaut(db: Db, penggunaId: string): Promise<string[]> {
	const baris = await db
		.select({ provider: akunOauth.provider })
		.from(akunOauth)
		.where(eq(akunOauth.penggunaId, penggunaId));
	return baris.map((b) => b.provider);
}
