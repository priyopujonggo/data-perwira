import { kecamatan, slugify } from './kecamatan';

/** Indikator tambahan: berkas src/lib/data/indikator/<kode>.json (keluaran scripts/bps_etl.py --indikator). */
export interface Indikator {
	meta: {
		kode: string;
		nama: string;
		satuan: string;
		topik: string;
		deskripsi?: string;
		bpsVar?: number;
	};
	sumber: Record<string, string>;
	data: Record<string, Record<string, number>>;
}

const berkas = import.meta.glob<Indikator>('./indikator/*.json', {
	eager: true,
	import: 'default'
});

export const semuaIndikator: Indikator[] = Object.values(berkas).sort((a, b) =>
	a.meta.kode.localeCompare(b.meta.kode)
);

export const topikList: string[] = [...new Set(semuaIndikator.map((i) => slugify(i.meta.topik)))];

export const indikatorTopik = (topik: string): Indikator[] =>
	semuaIndikator.filter((i) => slugify(i.meta.topik) === topik);

export const namaTopik = (topik: string): string =>
	indikatorTopik(topik)[0]?.meta.topik.replace(/^./, (c) => c.toUpperCase()) ?? topik;

export const tahunIndikator = (i: Indikator): number[] =>
	Object.keys(i.data)
		.map(Number)
		.sort((a, b) => a - b);

export interface BarisNilai {
	kode: string;
	nama: string;
	slug: string;
	nilai: number;
}

/** Nilai per kecamatan untuk satu tahun, urut dari terbesar. */
export function barisTahun(i: Indikator, tahun: number): BarisNilai[] {
	const d = i.data[String(tahun)] ?? {};
	return kecamatan
		.filter((k) => k.kode in d)
		.map((k) => ({ kode: k.kode, nama: k.nama, slug: k.slug, nilai: d[k.kode] }))
		.sort((a, b) => b.nilai - a.nilai || a.nama.localeCompare(b.nama, 'id'));
}
