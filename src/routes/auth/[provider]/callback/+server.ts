import { error, redirect } from '@sveltejs/kit';
import { ambilEnv } from '#lib/server/env';
import { ambilDb } from '#lib/server/db';
import { daftarAdmin, masukOauth } from '#lib/server/auth/akun';
import { mulaiSesi } from '#lib/server/auth/mulai';
import { adalahPenyedia, ambilProfil, amankanTujuan, tukarKode } from '#lib/server/auth/oauth';
import type { RequestHandler } from './$types';

export const prerender = false;

const gagal = (pesan: string): never => redirect(303, `/masuk?galat=${encodeURIComponent(pesan)}`);

export const GET: RequestHandler = async ({ params, url, cookies }) => {
	if (!adalahPenyedia(params.provider)) error(404, 'Penyedia login tidak tersedia');
	const state = cookies.get('oauth_state');
	const verifier = cookies.get('oauth_verifier');
	const next = amankanTujuan(cookies.get('oauth_next'));
	for (const n of ['oauth_state', 'oauth_verifier', 'oauth_next'])
		cookies.delete(n, { path: '/auth' });

	if (url.searchParams.get('error')) gagal('Login dibatalkan.');
	const kode = url.searchParams.get('code');
	// state wajib cocok: melindungi dari login CSRF
	if (!kode || !state || !verifier || url.searchParams.get('state') !== state) {
		gagal('Sesi login kedaluwarsa atau tidak valid. Coba lagi.');
	}

	let hasil;
	try {
		const asal = ambilEnv('APP_URL') ?? url.origin;
		const token = await tukarKode(params.provider, asal, kode!, verifier!);
		const profil = await ambilProfil(params.provider, token);
		hasil = await masukOauth(ambilDb(), profil, daftarAdmin(ambilEnv('ADMIN_EMAIL')));
	} catch (e) {
		console.error('[auth]', e instanceof Error ? e.message : e);
		return gagal('Gagal menghubungi penyedia login. Coba lagi.');
	}
	if (!hasil.ok) return gagal(hasil.pesan);
	await mulaiSesi(ambilDb(), cookies, hasil.data.id);
	redirect(303, next);
};
