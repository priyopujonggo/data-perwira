/// <reference types="unplugin-icons/types/svelte" />
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			/** Pengguna yang login (null bila tamu). Baru dicari ke database saat dipanggil, hasilnya disimpan per permintaan. */
			ambilPengguna: () => Promise<import('#lib/server/auth/sesi').PenggunaSesi | null>;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
