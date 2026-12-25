import { redirect } from '@sveltejs/kit';
import { ambilDb } from '#lib/server/db';
import { hapusSesi, NAMA_COOKIE } from '#lib/server/auth/sesi';
import type { RequestHandler } from './$types';

export const prerender = false;

export const POST: RequestHandler = async ({ cookies }) => {
	const token = cookies.get(NAMA_COOKIE);
	if (token) await hapusSesi(ambilDb(), token);
	cookies.delete(NAMA_COOKIE, { path: '/' });
	redirect(303, '/');
};
