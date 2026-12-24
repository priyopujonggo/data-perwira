import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const prerender = false;

/** Dipakai navbar (halaman statis) untuk tahu siapa yang sedang login. */
export const GET: RequestHandler = async ({ locals }) => {
	const p = await locals.ambilPengguna();
	return json({ pengguna: p ? { nama: p.nama, avatar: p.avatar, peran: p.peran } : null });
};
