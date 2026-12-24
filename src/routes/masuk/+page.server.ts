import { fail, redirect } from '@sveltejs/kit';
import { ambilDb } from '#lib/server/db';
import { teks } from '#lib/server/auth/form';
import { masukManual } from '#lib/server/auth/akun';
import { dalamBatas, resetBatas } from '#lib/server/auth/batas';
import { mulaiSesi } from '#lib/server/auth/mulai';
import { amankanTujuan, PENYEDIA, penyediaAktif } from '#lib/server/auth/oauth';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ locals, url }) => {
	const next = amankanTujuan(url.searchParams.get('next'));
	if (await locals.ambilPengguna()) redirect(303, next);
	return {
		next,
		galat: url.searchParams.get('galat'),
		penyedia: penyediaAktif().map((id) => ({ id, label: PENYEDIA[id].label }))
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress, url }) => {
		const f = await request.formData();
		const email = teks(f, 'email');
		const sandi = teks(f, 'sandi');
		const next = amankanTujuan(url.searchParams.get('next'));
		const kunci = `masuk:${getClientAddress()}:${email.trim().toLowerCase()}`;
		if (!dalamBatas(kunci, 8, 15 * 60_000)) {
			return fail(429, { email, pesan: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' });
		}
		const db = ambilDb();
		const p = await masukManual(db, email, sandi);
		if (!p) return fail(400, { email, pesan: 'Email atau sandi salah.' });
		resetBatas(kunci);
		await mulaiSesi(db, cookies, p.id);
		redirect(303, next);
	}
};
