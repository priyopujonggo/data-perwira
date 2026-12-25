import { redirect } from '@sveltejs/kit';
import { ambilDb } from '#lib/server/db';
import { akunTertaut } from '#lib/server/auth/akun';
import { hapusSemuaSesi, NAMA_COOKIE } from '#lib/server/auth/sesi';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ locals }) => {
	const p = await locals.ambilPengguna();
	if (!p) redirect(303, '/masuk?next=/akun');
	return { pengguna: p, tertaut: await akunTertaut(ambilDb(), p.id) };
};

export const actions: Actions = {
	/** Keluar dari semua perangkat. */
	keluarSemua: async ({ locals, cookies }) => {
		const p = await locals.ambilPengguna();
		if (p) await hapusSemuaSesi(ambilDb(), p.id);
		cookies.delete(NAMA_COOKIE, { path: '/' });
		redirect(303, '/masuk');
	}
};
