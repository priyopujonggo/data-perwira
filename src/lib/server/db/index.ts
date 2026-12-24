import { ambilEnv } from '../env';
import { buatKlien, type Db } from './klien';

let klien: ReturnType<typeof buatKlien> | undefined;

/**
 * Koneksi database untuk kode server SvelteKit. Dibuat saat pertama dipakai, bukan saat modul dimuat,
 * jadi `vite build` (prerender) tidak butuh DATABASE_URL. Skrip CLI memakai buatKlien() langsung.
 */
export function ambilDb(): Db {
	klien ??= buatKlien(
		(() => {
			const url = ambilEnv('DATABASE_URL');
			if (!url) throw new Error('DATABASE_URL belum di-set di .env');
			return url;
		})()
	);
	return klien.db;
}
