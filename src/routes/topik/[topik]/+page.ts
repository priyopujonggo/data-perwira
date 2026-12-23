import { error } from '@sveltejs/kit';
import { indikatorTopik, topikList } from '#lib/data/indikator';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => topikList.map((topik) => ({ topik }));

export const load: PageLoad = ({ params }) => {
	if (indikatorTopik(params.topik).length === 0) error(404, 'Topik tidak ditemukan');
	return { topik: params.topik };
};
