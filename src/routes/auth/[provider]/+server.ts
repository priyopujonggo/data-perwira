import { error } from '@sveltejs/kit';
import { ambilEnv } from '#lib/server/env';
import {
	adalahPenyedia,
	amankanTujuan,
	buatTantangan,
	kunciPenyedia,
	urlMasuk
} from '#lib/server/auth/oauth';
import type { RequestHandler } from './$types';

export const prerender = false;

/** Mulai login OAuth: simpan state + PKCE verifier di cookie singkat, lalu arahkan ke penyedia. */
export const GET: RequestHandler = ({ params, url, cookies }) => {
	if (!adalahPenyedia(params.provider) || !kunciPenyedia(params.provider)) {
		error(404, 'Penyedia login tidak tersedia');
	}
	const asal = ambilEnv('APP_URL') ?? url.origin;
	const { state, verifier, challenge } = buatTantangan();
	const opsi = { path: '/auth', httpOnly: true, sameSite: 'lax', maxAge: 600 } as const;
	cookies.set('oauth_state', state, opsi);
	cookies.set('oauth_verifier', verifier, opsi);
	cookies.set('oauth_next', amankanTujuan(url.searchParams.get('next')), opsi);
	// redirect() di SvelteKit 3 menolak URL eksternal, jadi pakai Response 302 biasa
	// (cookie yang di-set lewat cookies.set tetap ikut terkirim).
	return new Response(null, {
		status: 302,
		headers: { location: urlMasuk(params.provider, asal, state, challenge) }
	});
};
