import { fail, redirect } from '@sveltejs/kit';
import { ambilDb } from '#lib/server/db';
import { teks } from '#lib/server/auth/form';
import { daftarManual } from '#lib/server/auth/akun';
import { dalamBatas } from '#lib/server/auth/batas';
import { mulaiSesi } from '#lib/server/auth/mulai';
import { PENYEDIA, penyediaAktif } from '#lib/server/auth/oauth';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ locals }) => {
	if (await locals.ambilPengguna()) redirect(303, '/akun');
	return { penyedia: penyediaAktif().map((id) => ({ id, label: PENYEDIA[id].label })) };
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const f = await request.formData();
		const nama = teks(f, 'nama');
		const email = teks(f, 'email');
		const sandi = teks(f, 'sandi');
		if (sandi !== teks(f, 'ulangi')) {
			return fail(400, { nama, email, pesan: 'Ulangi sandi tidak sama.' });
		}
		if (!dalamBatas(`daftar:${getClientAddress()}`, 5, 60 * 60_000)) {
			return fail(429, {
				nama,
				email,
				pesan: 'Terlalu banyak pendaftaran dari alamat ini. Coba lagi nanti.'
			});
		}
		const db = ambilDb();
		const hasil = await daftarManual(db, { nama, email, sandi });
		if (!hasil.ok) return fail(400, { nama, email, pesan: hasil.pesan });
		await mulaiSesi(db, cookies, hasil.data.id);
		redirect(303, '/akun');
	}
};
