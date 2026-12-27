/**
 * Jenis bagan per indikator. Satu jenis untuk semua indikator terasa monoton dan sebagian
 * memang salah bentuk (rasio bukan jumlah, fasilitas lebih enak dibaca di peta). Aturan dicocokkan
 * dari awal kode indikator; yang tidak cocok memakai balok isometrik.
 */
export type JenisBagan = 'bar' | 'peringkat' | 'peta' | 'titik';

const aturan: [RegExp, JenisBagan][] = [
	[/^rasio_/, 'titik'],
	[/^(sekolah_|puskesmas|pustu|industri_perusahaan|koperasi_)/, 'peta'],
	[/^(murid_|padi_|penduduk|lahan_)/, 'bar'],
	[/^(guru_|jagung_|ubi_|sapi_|kambing_|nakes_|industri_tenaga|kelahiran|kematian)/, 'peringkat']
];

export const jenisBagan = (kode: string): JenisBagan =>
	aturan.find(([r]) => r.test(kode))?.[1] ?? 'bar';

export const median = (a: number[]): number => {
	if (a.length === 0) return 0;
	const s = [...a].sort((x, y) => x - y);
	const m = s.length >> 1;
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
