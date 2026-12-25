import { fail, redirect } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { ambilDb } from '#lib/server/db';
import { laporan } from '#lib/server/db/schema';
import { teks } from '#lib/server/auth/form';
import { dalamBatas } from '#lib/server/auth/batas';
import { validasiLaporan } from '#lib/laporan';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ locals, url }) => {
	const p = await locals.ambilPengguna();
	if (!p) redirect(303, `/masuk?next=${encodeURIComponent(`/lapor${url.search}`)}`);
	const q = (k: string) => url.searchParams.get(k)?.slice(0, 80) ?? '';
	return { awal: { indikator: q('indikator'), wilayah: q('wilayah'), tahun: q('tahun') } };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const p = await locals.ambilPengguna();
		if (!p) redirect(303, '/masuk?next=/lapor');
		const f = await request.formData();
		const m = {
			indikator: teks(f, 'indikator'),
			wilayah: teks(f, 'wilayah'),
			tahun: teks(f, 'tahun'),
			pesan: teks(f, 'pesan')
		};
		if (!dalamBatas(`lapor:${p.id}`, 5, 60 * 60_000)) {
			return fail(429, {
				...m,
				galat: 'Anda sudah mengirim 5 laporan dalam satu jam. Coba lagi nanti.'
			});
		}
		const v = validasiLaporan(m);
		if (!v.ok) return fail(400, { ...m, galat: v.pesan });
		await ambilDb()
			.insert(laporan)
			.values({ id: randomUUID(), penggunaId: p.id, ...v.data });
		return { terkirim: true as const };
	}
};
