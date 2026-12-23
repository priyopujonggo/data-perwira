import { error } from '@sveltejs/kit';
import { kecamatan, kecamatanBySlug, tahunList } from '#lib/data/kecamatan';
import type { EntryGenerator, PageLoad } from './$types';

// Kartu pertumbuhan butuh data minimal dua tahun
export const entries: EntryGenerator = () =>
	tahunList.length > 1 ? kecamatan.map((k) => ({ slug: k.slug })) : [];

export const load: PageLoad = ({ params }) => {
	if (tahunList.length < 2 || !kecamatanBySlug(params.slug)) {
		error(404, 'Kartu tidak tersedia');
	}
	return { slug: params.slug };
};
