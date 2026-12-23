import { error } from '@sveltejs/kit';
import { kecamatan, kecamatanBySlug } from '#lib/data/kecamatan';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => kecamatan.map((k) => ({ slug: k.slug }));

export const load: PageLoad = ({ params }) => {
	if (!kecamatanBySlug(params.slug)) error(404, 'Kecamatan tidak ditemukan');
	return { slug: params.slug };
};
