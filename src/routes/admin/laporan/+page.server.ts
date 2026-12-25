import { error, fail } from '@sveltejs/kit';
import { desc, eq, sql } from 'drizzle-orm';
import { ambilDb } from '#lib/server/db';
import { laporan, pengguna } from '#lib/server/db/schema';
import { teks } from '#lib/server/auth/form';
import { adalahStatus } from '#lib/laporan';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ url }) => {
	const saring = url.searchParams.get('status') ?? 'aktif';
	const db = ambilDb();
	const kondisi =
		saring === 'semua'
			? undefined
			: saring === 'aktif'
				? sql`${laporan.status} in ('baru','diproses')`
				: adalahStatus(saring)
					? eq(laporan.status, saring)
					: undefined;
	const baris = await db
		.select({
			id: laporan.id,
			indikator: laporan.indikator,
			wilayah: laporan.wilayah,
			tahun: laporan.tahun,
			pesan: laporan.pesan,
			status: laporan.status,
			dibuat: laporan.dibuat,
			pelapor: pengguna.nama,
			email: pengguna.email
		})
		.from(laporan)
		.leftJoin(pengguna, eq(pengguna.id, laporan.penggunaId))
		.where(kondisi)
		.orderBy(desc(laporan.dibuat))
		.limit(200);
	return { saring, baris: baris.map((b) => ({ ...b, dibuat: b.dibuat.toISOString() })) };
};

export const actions: Actions = {
	/** Layout hanya menjaga load; action harus memeriksa peran sendiri. */
	status: async ({ request, locals }) => {
		const p = await locals.ambilPengguna();
		if (p?.peran !== 'admin') error(403, 'Hanya admin.');
		const f = await request.formData();
		const id = teks(f, 'id');
		const st = teks(f, 'status');
		if (!id || !adalahStatus(st)) return fail(400, { galat: 'Permintaan tidak valid.' });
		await ambilDb()
			.update(laporan)
			.set({ status: st, ditangani: st === 'baru' ? null : new Date() })
			.where(eq(laporan.id, id));
		return { ok: true };
	}
};
