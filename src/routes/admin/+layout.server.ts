import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

// Seluruh /admin dirender di server dan wajib login sebagai admin
export const prerender = false;

export const load: LayoutServerLoad = async ({ locals }) => {
	const p = await locals.ambilPengguna();
	if (!p) redirect(303, '/masuk?next=/admin');
	if (p.peran !== 'admin') error(403, 'Halaman ini hanya untuk admin.');
	return { admin: p };
};
