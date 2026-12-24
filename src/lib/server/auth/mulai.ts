import type { Cookies } from '@sveltejs/kit';
import type { Db } from '../db/klien';
import { buatSesi, NAMA_COOKIE } from './sesi';

/** Membuat sesi baru dan memasang cookie-nya (httpOnly, SameSite=Lax; `secure` otomatis di HTTPS). */
export async function mulaiSesi(db: Db, cookies: Cookies, penggunaId: string) {
	const { token, kedaluwarsa } = await buatSesi(db, penggunaId);
	cookies.set(NAMA_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		expires: kedaluwarsa
	});
}
