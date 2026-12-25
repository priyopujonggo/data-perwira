import { count, desc, eq, gt, max, min, sql } from 'drizzle-orm';
import { ambilDb } from '#lib/server/db';
import { imporLog, indikator, nilai, laporan, pengguna, sesi } from '#lib/server/db/schema';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const db = ambilDb();
	const [[total], [adminCount], [aktif]] = await Promise.all([
		db.select({ n: count() }).from(pengguna),
		db.select({ n: count() }).from(pengguna).where(eq(pengguna.peran, 'admin')),
		db.select({ n: count() }).from(sesi).where(gt(sesi.kedaluwarsa, new Date()))
	]);
	const [{ n: laporanBaru }] = await db
		.select({ n: count() })
		.from(laporan)
		.where(eq(laporan.status, 'baru'));
	const [daftarIndikator, log, orang] = await Promise.all([
		db
			.select({
				kode: indikator.kode,
				nama: indikator.nama,
				topik: indikator.topik,
				satuan: indikator.satuan,
				barisNilai: count(nilai.tahun),
				dari: min(nilai.tahun),
				sampai: max(nilai.tahun)
			})
			.from(indikator)
			.leftJoin(nilai, eq(nilai.indikator, indikator.kode))
			.groupBy(indikator.kode)
			.orderBy(indikator.topik, indikator.kode),
		db.select().from(imporLog).orderBy(desc(imporLog.waktu)).limit(10),
		db
			.select({
				id: pengguna.id,
				nama: pengguna.nama,
				email: pengguna.email,
				peran: pengguna.peran,
				terverifikasi: pengguna.emailTerverifikasi,
				dibuat: pengguna.dibuat,
				terakhirMasuk: pengguna.terakhirMasuk,
				metode: sql<string>`case when ${pengguna.sandiHash} is not null then 'sandi' else 'oauth' end`
			})
			.from(pengguna)
			.orderBy(desc(pengguna.dibuat))
			.limit(50)
	]);
	return {
		ringkas: { pengguna: total.n, admin: adminCount.n, sesiAktif: aktif.n },
		laporanBaru,
		indikator: daftarIndikator,
		log: log.map((l) => ({ ...l, waktu: l.waktu.toISOString() })),
		orang: orang.map((o) => ({
			...o,
			dibuat: o.dibuat.toISOString(),
			terakhirMasuk: o.terakhirMasuk?.toISOString() ?? null
		}))
	};
};
