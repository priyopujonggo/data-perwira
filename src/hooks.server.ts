import type { Handle } from '@sveltejs/kit/hooks';
import { ambilDb } from '#lib/server/db';
import { cariSesi, NAMA_COOKIE, type PenggunaSesi } from '#lib/server/auth/sesi';

// Halaman yang bergantung pada sesi tidak boleh di-cache oleh browser/proxy
const TANPA_CACHE = ['/admin', '/akun', '/masuk', '/daftar', '/auth', '/api', '/keluar'];

export const handle: Handle = async ({ event, resolve }) => {
	let dicari: Promise<PenggunaSesi | null> | undefined;
	event.locals.ambilPengguna = () =>
		(dicari ??= (async () => {
			const token = event.cookies.get(NAMA_COOKIE);
			if (!token) return null;
			const hasil = await cariSesi(ambilDb(), token);
			if (!hasil) {
				event.cookies.delete(NAMA_COOKIE, { path: '/' });
				return null;
			}
			if (hasil.diperpanjang) {
				event.cookies.set(NAMA_COOKIE, token, {
					path: '/',
					httpOnly: true,
					sameSite: 'lax',
					expires: hasil.diperpanjang
				});
			}
			return hasil.pengguna;
		})());

	const respons = await resolve(event);
	respons.headers.set('x-content-type-options', 'nosniff');
	respons.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	respons.headers.set('x-frame-options', 'DENY');
	if (TANPA_CACHE.some((p) => event.url.pathname === p || event.url.pathname.startsWith(p + '/'))) {
		respons.headers.set('cache-control', 'no-store');
	}
	return respons;
};
