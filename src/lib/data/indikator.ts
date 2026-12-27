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

const indikatorDasar: Indikator[] = Object.values(berkas).sort((a, b) =>
	a.meta.kode.localeCompare(b.meta.kode)
);

/**
 * Indikator turunan: hasil bagi dua indikator dasar, dihitung saat build dan tidak disimpan di
 * database. Hanya tahun yang tersedia di kedua indikator yang dihitung, dan kecamatan tanpa
 * pembagi (mis. tidak punya sekolah) tidak ditampilkan.
 */
interface DefinisiRasio {
	kode: string;
	nama: string;
	satuan: string;
	atas: string;
	bawah: string;
	catatan: string;
}

const CATATAN_RASIO =
	'Rata-rata gabungan negeri dan swasta; ini gambaran beban, bukan ukuran mutu pendidikan.';

const definisiRasio: DefinisiRasio[] = [
	{
		kode: 'rasio_murid_guru_sd_mi',
		nama: 'Murid per guru SD dan MI',
		satuan: 'murid per guru',
		atas: 'murid_sd_mi',
		bawah: 'guru_sd_mi',
		catatan: CATATAN_RASIO
	},
	{
		kode: 'rasio_murid_sekolah_sd_mi',
		nama: 'Murid per sekolah SD dan MI',
		satuan: 'murid per sekolah',
		atas: 'murid_sd_mi',
		bawah: 'sekolah_sd_mi',
		catatan: CATATAN_RASIO
	},
	{
		kode: 'rasio_murid_guru_smp_mts',
		nama: 'Murid per guru SMP dan MTs',
		satuan: 'murid per guru',
		atas: 'murid_smp_mts',
		bawah: 'guru_smp_mts',
		catatan: CATATAN_RASIO
	},
	{
		kode: 'rasio_murid_sekolah_smp_mts',
		nama: 'Murid per sekolah SMP dan MTs',
		satuan: 'murid per sekolah',
		atas: 'murid_smp_mts',
		bawah: 'sekolah_smp_mts',
		catatan: CATATAN_RASIO
	},
	{
		kode: 'rasio_murid_guru_sma_smk_ma',
		nama: 'Murid per guru SMA, SMK, dan MA',
		satuan: 'murid per guru',
		atas: 'murid_sma_smk_ma',
		bawah: 'guru_sma_smk_ma',
		catatan: CATATAN_RASIO
	},
	{
		kode: 'rasio_murid_sekolah_sma_smk_ma',
		nama: 'Murid per sekolah SMA, SMK, dan MA',
		satuan: 'murid per sekolah',
		atas: 'murid_sma_smk_ma',
		bawah: 'sekolah_sma_smk_ma',
		catatan: CATATAN_RASIO
	},
	{
		kode: 'rasio_guru_sekolah_tk_ra',
		nama: 'Guru per sekolah TK dan RA',
		satuan: 'guru per sekolah',
		atas: 'guru_tk_ra',
		bawah: 'sekolah_tk_ra',
		catatan: 'Jumlah murid TK dan RA tidak tersedia, sehingga yang dihitung guru per sekolah.'
	},
	{
		kode: 'rasio_tenaga_kerja_perusahaan_industri',
		nama: 'Tenaga kerja per perusahaan industri',
		satuan: 'orang per perusahaan',
		atas: 'industri_tenaga_kerja',
		bawah: 'industri_perusahaan',
		catatan:
			'Menunjukkan skala rata-rata satu perusahaan, bukan jumlah pekerja di kecamatan itu. Di kecamatan dengan sedikit perusahaan, satu pabrik besar bisa menaikkan rata-rata.'
	}
];

function hitungRasio(dasar: Indikator[], d: DefinisiRasio): Indikator | undefined {
	const a = dasar.find((i) => i.meta.kode === d.atas);
	const b = dasar.find((i) => i.meta.kode === d.bawah);
	if (!a || !b) return undefined;
	const data: Indikator['data'] = {};
	const sumber: Indikator['sumber'] = {};
	for (const th of Object.keys(a.data).filter((t) => t in b.data)) {
		const baris: Record<string, number> = {};
		for (const [kode, x] of Object.entries(a.data[th])) {
			const y = b.data[th][kode];
			if (y > 0) baris[kode] = Math.round((x / y) * 100) / 100;
		}
		if (Object.keys(baris).length === 0) continue;
		data[th] = baris;
		sumber[th] = `Dihitung dari ${[...new Set([a.sumber[th], b.sumber[th]])].join(' dan ')}`;
	}
	if (Object.keys(data).length === 0) return undefined;
	return {
		meta: {
			kode: d.kode,
			nama: d.nama,
			satuan: d.satuan,
			topik: a.meta.topik,
			deskripsi: `${a.meta.nama} dibagi ${b.meta.nama.toLowerCase()}, hanya untuk tahun yang kedua datanya tersedia. Kecamatan tanpa pembagi tidak ditampilkan. ${d.catatan}`
		},
		sumber,
		data
	};
}

export const semuaIndikator: Indikator[] = [
	...indikatorDasar,
	...definisiRasio.map((d) => hitungRasio(indikatorDasar, d)).filter((i) => i !== undefined)
];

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
