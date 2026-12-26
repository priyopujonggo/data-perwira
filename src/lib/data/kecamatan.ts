import peta from './peta.json';
import pendudukJson from './penduduk.json';
import { slugify } from '../slug';

export { slugify };

// Penduduk per kecamatan per tahun ada di penduduk.json. Isi file itu dihasilkan/ditambah
// oleh scripts/bps_etl.py (BPS WebAPI). Situs otomatis memakai tahun terbaru yang tersedia.
const tahunTersedia = Object.keys(pendudukJson.data)
	.map(Number)
	.sort((a, b) => a - b);
export const TAHUN_DATA = tahunTersedia[tahunTersedia.length - 1];
const sumberData = (pendudukJson.sumber as Record<string, string>)[String(TAHUN_DATA)] ?? 'BPS';
export const SUMBER = `${sumberData} · batas wilayah: BIG`;
const penduduk: Record<string, number> = (
	pendudukJson.data as Record<string, Record<string, number>>
)[String(TAHUN_DATA)];

export interface Kec {
	kode: string;
	nama: string;
	slug: string; // untuk URL: /kecamatan/<slug>
	d: string; // path SVG
	cx: number;
	cy: number;
	penduduk: number;
	luas: number; // km2, dari geometri batas BIG. Total kabupaten dekat angka BPS (±0,1%); per kecamatan belum diverifikasi
	kepadatan: number; // jiwa/km2
	rank: number; // 1 = terpadat
}

export const viewBox = peta.viewBox as [number, number, number, number];

const base = peta.kecamatan.map((k) => {
	const jiwa = penduduk[k.kode];
	if (jiwa == null)
		throw new Error(`penduduk.json: data ${TAHUN_DATA} tidak memuat kecamatan ${k.kode} ${k.nama}`);
	const luas = k.luas_km2_geom;
	return {
		kode: k.kode,
		nama: k.nama,
		slug: slugify(k.nama),
		d: k.d,
		cx: k.cx,
		cy: k.cy,
		penduduk: jiwa,
		luas,
		kepadatan: Math.round(jiwa / luas)
	};
});

export const kecamatan: Kec[] = [...base]
	.sort((a, b) => b.kepadatan - a.kepadatan)
	.map((k, i) => ({ ...k, rank: i + 1 }));

export const totalPenduduk = kecamatan.reduce((a, k) => a + k.penduduk, 0);
export const totalLuas = kecamatan.reduce((a, k) => a + k.luas, 0);
export const kepadatanKabupaten = Math.round(totalPenduduk / totalLuas);
export const terpadat = kecamatan[0];
export const fmt = (n: number, d = 0) =>
	new Intl.NumberFormat('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);

/** Warna isian peta berdasarkan peringkat: biru cobalt yang memudar ke arah kecamatan terjarang. */
export const warna = (rank: number, n = kecamatan.length) =>
	`color-mix(in oklab, var(--t-cobalt) ${Math.round(100 - ((rank - 1) / (n - 1)) * 58)}%, var(--t-paper))`;

/** Tiga kecamatan terpadat: porsi penduduk dan porsi luas (dihitung dari data di atas). */
const tiga = kecamatan.slice(0, 3);
export const tigaTerpadat = {
	nama: tiga.map((k) => k.nama),
	pendudukPersen: (tiga.reduce((a, k) => a + k.penduduk, 0) / totalPenduduk) * 100,
	luasPersen: (tiga.reduce((a, k) => a + k.luas, 0) / totalLuas) * 100
};

export const kecamatanBySlug = (slug: string) => kecamatan.find((k) => k.slug === slug);
export const terjarang = kecamatan[kecamatan.length - 1];

// ---------- Multi-tahun ----------
// Data per tahun ada di penduduk.json. Jumlah kabupaten per tahun = jumlah 18 kecamatan.

export const tahunList: number[] = tahunTersedia;
export const sumberTahun = (t: number): string =>
	(pendudukJson.sumber as Record<string, string>)[String(t)] ?? 'BPS';

export type JenisData = 'sensus' | 'proyeksi' | 'lain';
/** Dikenali dari teks sumber: "Sensus ..." = hasil pencacahan, "Proyeksi ..." = perkiraan. */
export const jenisData = (t: number): JenisData => {
	const s = sumberTahun(t);
	return /sensus/i.test(s) ? 'sensus' : /proyeksi/i.test(s) ? 'proyeksi' : 'lain';
};

const dataTahun = pendudukJson.data as Record<string, Record<string, number>>;
export const pendudukTahun = (kode: string, t: number): number => dataTahun[String(t)][kode];
export const totalTahun = (t: number): number =>
	Object.values(dataTahun[String(t)]).reduce((a, b) => a + b, 0);

export interface Perubahan {
	kode: string;
	nama: string;
	slug: string;
	dari: number;
	ke: number;
	selisih: number;
	persen: number; // total perubahan selama periode
	pertahun: number; // laju rata-rata per tahun (majemuk), supaya periode berbeda panjang bisa dibandingkan
	rank: number; // 1 = tumbuh tercepat
}

const laju = (awal: number, akhir: number, tahun: number) =>
	(Math.pow(akhir / awal, 1 / tahun) - 1) * 100;

export function perubahan(dari: number, ke: number): Perubahan[] {
	const baris = kecamatan.map((k) => {
		const a = pendudukTahun(k.kode, dari);
		const b = pendudukTahun(k.kode, ke);
		return {
			kode: k.kode,
			nama: k.nama,
			slug: k.slug,
			dari: a,
			ke: b,
			selisih: b - a,
			persen: (b / a - 1) * 100,
			pertahun: laju(a, b, ke - dari)
		};
	});
	return baris.sort((x, y) => y.persen - x.persen).map((r, i) => ({ ...r, rank: i + 1 }));
}

export function perubahanKabupaten(dari: number, ke: number) {
	const a = totalTahun(dari);
	const b = totalTahun(ke);
	return {
		dari: a,
		ke: b,
		selisih: b - a,
		persen: (b / a - 1) * 100,
		pertahun: laju(a, b, ke - dari)
	};
}

export interface Periode {
	value: string;
	label: string;
	dari: number;
	ke: number;
}
/**
 * Tonggak perbandingan: tahun sensus + tahun terbaru. Tahun-tahun proyeksi di antaranya tetap
 * tampil di grafik dan tabel, tetapi tidak dijadikan pasangan perbandingan sendiri-sendiri
 * (selisih setahun hanya mengikuti asumsi proyeksi, bukan pengamatan). Bila tak ada yang
 * berlabel sensus, semua tahun dipakai.
 */
const tonggak: number[] = (() => {
	const t = tahunList.filter((x, i) => i === tahunList.length - 1 || jenisData(x) === 'sensus');
	return t.length >= 2 ? t : tahunList;
})();
/** Pasangan tonggak berurutan. */
export const periodeRuas: Periode[] = tonggak.slice(1).map((ke, i) => {
	const dari = tonggak[i];
	return { value: `${dari}-${ke}`, label: `${dari} → ${ke}`, dari, ke };
});
/** Pilihan rentang: tiap ruas, ditambah rentang penuh bila ada lebih dari satu ruas. */
export const periodeOpsi: Periode[] = (() => {
	if (periodeRuas.length < 2) return periodeRuas;
	const dari = tonggak[0];
	const ke = tonggak[tonggak.length - 1];
	return [
		...periodeRuas,
		{ value: `${dari}-${ke}`, label: `${dari} → ${ke} (seluruhnya)`, dari, ke }
	];
})();

export interface TitikTahun {
	tahun: number;
	jiwa: number;
	jenis: JenisData;
}
export const deret = (kode: string): TitikTahun[] =>
	tahunList.map((t) => ({ tahun: t, jiwa: pendudukTahun(kode, t), jenis: jenisData(t) }));
export const deretKabupaten = (): TitikTahun[] =>
	tahunList.map((t) => ({ tahun: t, jiwa: totalTahun(t), jenis: jenisData(t) }));

export const fmtPersen = (n: number, d = 1) => `${n > 0 ? '+' : ''}${fmt(n, d)}%`;
