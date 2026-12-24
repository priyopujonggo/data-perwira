/** Nilai teks dari FormData; field yang hilang atau berupa berkas dianggap string kosong. */
export function teks(f: FormData, nama: string): string {
	const v = f.get(nama);
	return typeof v === 'string' ? v : '';
}
