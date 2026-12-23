import { buatKlien, urlDariEnv } from './klien';

// Dipakai kode server SvelteKit (load/actions). Memakai process.env agar tidak bergantung pada
// modul env bawaan SvelteKit yang berbeda antar versi. Skrip CLI memakai buatKlien() langsung.
export const { db } = buatKlien(urlDariEnv());
