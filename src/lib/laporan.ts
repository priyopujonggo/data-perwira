export const STATUS_LAPORAN = ['baru', 'diproses', 'selesai', 'ditolak'] as const;
export type StatusLaporan = (typeof STATUS_LAPORAN)[number];

export function adalahStatus(v: string): v is StatusLaporan {
	return (STATUS_LAPORAN as readonly string[]).includes(v);
}

export type Masukan = { indikator: string; wilayah: string; tahun: string; pesan: string };

/** Validasi form laporan. Mengembalikan data bersih atau pesan galat. */
export function validasiLaporan(m: Masukan):
	| {
			ok: true;
			data: {
				indikator: string | null;
				wilayah: string | null;
				tahun: number | null;
				pesan: string;
			};
	  }
	| { ok: false; pesan: string } {
	const pesan = m.pesan.trim();
	if (pesan.length < 10) return { ok: false, pesan: 'Jelaskan masalahnya minimal 10 karakter.' };
	if (pesan.length > 1000) return { ok: false, pesan: 'Pesan maksimal 1000 karakter.' };
	let tahun: number | null = null;
	if (m.tahun.trim()) {
		tahun = Number(m.tahun);
		if (!Number.isInteger(tahun) || tahun < 1900 || tahun > 2100) {
			return { ok: false, pesan: 'Tahun tidak valid.' };
		}
	}
	const potong = (v: string, n: number) => v.trim().slice(0, n) || null;
	return {
		ok: true,
		data: { indikator: potong(m.indikator, 80), wilayah: potong(m.wilayah, 80), tahun, pesan }
	};
}
