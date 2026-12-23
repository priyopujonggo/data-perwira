import { and, eq, sql } from 'drizzle-orm';
import { slugify } from '../../slug';
import type { Db } from './klien';
import { imporLog, indikator, nilai, wilayah } from './schema';

/** Isi berkas penduduk.json (format keluaran scripts/bps_etl.py). */
export interface BerkasIndikator {
	sumber: Record<string, string>; // tahun → sumber
	data: Record<string, Record<string, number>>; // tahun → kode kecamatan → nilai
}

export interface BerkasPeta {
	sumber: string;
	total_km2_geom: number;
	kecamatan: { kode: string; nama: string; luas_km2_geom: number }[];
}

export interface DefIndikator {
	kode: string;
	nama: string;
	satuan: string;
	topik: string;
	deskripsi?: string;
	bpsVar?: number;
}

export const KABUPATEN = { kode: '33.03', nama: 'Purbalingga' } as const;

export const INDIKATOR_PENDUDUK: DefIndikator = {
	kode: 'penduduk',
	nama: 'Jumlah penduduk',
	satuan: 'jiwa',
	topik: 'kependudukan'
};

export interface RingkasanImpor {
	baru: number;
	berubah: number;
	tetap: number;
}

/** Masukkan kabupaten dan kecamatan (nama, slug, luas dari geometri). Aman dijalankan berulang. */
export async function imporWilayah(db: Db, peta: BerkasPeta): Promise<number> {
	const baris = [
		{
			kode: KABUPATEN.kode,
			nama: KABUPATEN.nama,
			slug: slugify(KABUPATEN.nama),
			tingkat: 'kabupaten' as const,
			induk: null,
			luasKm2: peta.total_km2_geom,
			luasSumber: peta.sumber
		},
		...peta.kecamatan.map((k) => ({
			kode: k.kode,
			nama: k.nama,
			slug: slugify(k.nama),
			tingkat: 'kecamatan' as const,
			induk: KABUPATEN.kode,
			luasKm2: k.luas_km2_geom,
			luasSumber: peta.sumber
		}))
	];
	await db.transaction(async (tx) => {
		for (const b of baris) {
			await tx
				.insert(wilayah)
				.values(b)
				.onConflictDoUpdate({
					target: wilayah.kode,
					set: { nama: b.nama, slug: b.slug, luasKm2: b.luasKm2, luasSumber: b.luasSumber }
				});
		}
	});
	return baris.length;
}

/**
 * Masukkan semua tahun dari satu berkas indikator. Semua-atau-tidak-sama-sekali:
 * tiap tahun harus memuat tepat seluruh kecamatan yang ada di tabel wilayah.
 */
export async function imporIndikator(
	db: Db,
	def: DefIndikator,
	berkas: BerkasIndikator,
	catatan?: string
): Promise<RingkasanImpor> {
	return db.transaction(async (tx) => {
		const kec = await tx
			.select({ kode: wilayah.kode })
			.from(wilayah)
			.where(eq(wilayah.tingkat, 'kecamatan'));
		const kodeAda = new Set(kec.map((k) => k.kode));
		if (kodeAda.size === 0) throw new Error('Tabel wilayah kosong: jalankan imporWilayah dulu.');

		const tahunList = Object.keys(berkas.data).sort((a, b) => Number(a) - Number(b));
		const rows: (typeof nilai.$inferInsert)[] = [];
		for (const th of tahunList) {
			const tahun = Number(th);
			if (!Number.isInteger(tahun)) throw new Error(`Tahun tidak valid: "${th}"`);
			const sumber = berkas.sumber[th];
			if (!sumber) throw new Error(`Tahun ${th}: sumber tidak diisi`);
			const isi = berkas.data[th];
			const kodeIsi = Object.keys(isi);
			const kurang = [...kodeAda].filter((k) => !(k in isi));
			const lebih = kodeIsi.filter((k) => !kodeAda.has(k));
			if (kurang.length || lebih.length) {
				throw new Error(
					`Tahun ${th}: kecamatan tidak cocok (kurang: ${kurang.join(',') || '-'}; tidak dikenal: ${lebih.join(',') || '-'})`
				);
			}
			for (const kode of kodeIsi) {
				const v = isi[kode];
				if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
					throw new Error(`Tahun ${th}, ${kode}: nilai tidak valid (${String(v)})`);
				}
				rows.push({ indikator: def.kode, wilayah: kode, tahun, nilai: v, sumber });
			}
		}

		await tx
			.insert(indikator)
			.values({
				kode: def.kode,
				nama: def.nama,
				satuan: def.satuan,
				topik: def.topik,
				deskripsi: def.deskripsi ?? null,
				bpsVar: def.bpsVar ?? null
			})
			.onConflictDoUpdate({
				target: indikator.kode,
				set: {
					nama: def.nama,
					satuan: def.satuan,
					topik: def.topik,
					deskripsi: def.deskripsi ?? null,
					bpsVar: def.bpsVar ?? null
				}
			});

		const lama = await tx.select().from(nilai).where(eq(nilai.indikator, def.kode));
		const peta = new Map(lama.map((r) => [`${r.wilayah}|${r.tahun}`, r]));
		const ringkas: RingkasanImpor = { baru: 0, berubah: 0, tetap: 0 };
		for (const r of rows) {
			const ada = peta.get(`${r.wilayah}|${r.tahun}`);
			if (!ada) ringkas.baru++;
			else if (ada.nilai !== r.nilai || ada.sumber !== r.sumber) ringkas.berubah++;
			else ringkas.tetap++;
		}

		const ubah = rows.filter((r) => {
			const ada = peta.get(`${r.wilayah}|${r.tahun}`);
			return !ada || ada.nilai !== r.nilai || ada.sumber !== r.sumber;
		});
		if (ubah.length) {
			await tx
				.insert(nilai)
				.values(ubah)
				.onConflictDoUpdate({
					target: [nilai.indikator, nilai.wilayah, nilai.tahun],
					set: {
						nilai: sql`excluded.nilai`,
						sumber: sql`excluded.sumber`,
						diperbarui: sql`now()`
					}
				});
		}

		await tx.insert(imporLog).values({
			indikator: def.kode,
			tahun: tahunList.join(','),
			...ringkas,
			catatan: catatan ?? null
		});
		return ringkas;
	});
}

/** Baca satu indikator dari DB dalam bentuk berkas yang dipakai situs (urut tahun dan kode). */
export async function eksporIndikator(db: Db, kode: string): Promise<BerkasIndikator> {
	const rows = await db
		.select({
			wilayah: nilai.wilayah,
			tahun: nilai.tahun,
			nilai: nilai.nilai,
			sumber: nilai.sumber
		})
		.from(nilai)
		.innerJoin(wilayah, eq(wilayah.kode, nilai.wilayah))
		.where(and(eq(nilai.indikator, kode), eq(wilayah.tingkat, 'kecamatan')))
		.orderBy(nilai.tahun, nilai.wilayah);
	if (rows.length === 0) throw new Error(`Indikator "${kode}" tidak punya data di database.`);

	const hasil: BerkasIndikator = { sumber: {}, data: {} };
	for (const r of rows) {
		const th = String(r.tahun);
		const sebelumnya = hasil.sumber[th];
		if (sebelumnya !== undefined && sebelumnya !== r.sumber) {
			throw new Error(`Tahun ${th}: sumber tidak seragam ("${sebelumnya}" vs "${r.sumber}")`);
		}
		hasil.sumber[th] = r.sumber;
		(hasil.data[th] ??= {})[r.wilayah] = r.nilai;
	}
	return hasil;
}

/** Berkas indikator tambahan (src/lib/data/indikator/<kode>.json): metadata + data per tahun. */
export interface BerkasIndikatorLengkap extends BerkasIndikator {
	meta: DefIndikator;
}

/** Kode semua indikator selain penduduk yang punya data di database. */
export async function daftarIndikatorTambahan(db: Db): Promise<string[]> {
	const rows = await db
		.selectDistinct({ kode: nilai.indikator })
		.from(nilai)
		.orderBy(nilai.indikator);
	return rows.map((r) => r.kode).filter((k) => k !== INDIKATOR_PENDUDUK.kode);
}

export async function eksporBerkasLengkap(db: Db, kode: string): Promise<BerkasIndikatorLengkap> {
	const [def] = await db.select().from(indikator).where(eq(indikator.kode, kode));
	if (!def) throw new Error(`Indikator "${kode}" tidak ada di database.`);
	const meta: DefIndikator = {
		kode: def.kode,
		nama: def.nama,
		satuan: def.satuan,
		topik: def.topik,
		...(def.deskripsi ? { deskripsi: def.deskripsi } : {}),
		...(def.bpsVar != null ? { bpsVar: def.bpsVar } : {})
	};
	return { meta, ...(await eksporIndikator(db, kode)) };
}
