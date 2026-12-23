/**
 * Memasukkan batas wilayah (peta.json) dan penduduk.json ke Postgres.
 * Indikator tambahan dibaca dari src/lib/data/indikator/*.json (keluaran bps_etl.py --indikator).
 * Aman dijalankan berulang: hanya baris yang berubah yang ditulis, dan tiap proses dicatat di impor_log.
 *
 *   bun run db:impor            (atau: npm run db:impor)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import {
	INDIKATOR_PENDUDUK,
	type BerkasIndikator,
	type BerkasIndikatorLengkap,
	type BerkasPeta,
	imporIndikator,
	imporWilayah
} from '../src/lib/server/db/impor';
import { buatKlien, urlDariEnv } from '../src/lib/server/db/klien';

const baca = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;

const peta = baca<BerkasPeta>('src/lib/data/peta.json');
const penduduk = baca<BerkasIndikator>('src/lib/data/penduduk.json');

const { db, tutup } = buatKlien(urlDariEnv());
try {
	const nWilayah = await imporWilayah(db, peta);
	console.log(`wilayah: ${nWilayah} baris (1 kabupaten + ${nWilayah - 1} kecamatan)`);
	const r = await imporIndikator(db, INDIKATOR_PENDUDUK, penduduk, 'scripts/db_impor.ts');
	console.log(`penduduk: baru ${r.baru}, berubah ${r.berubah}, tetap ${r.tetap}`);

	const folder = 'src/lib/data/indikator';
	const berkas = existsSync(folder)
		? readdirSync(folder)
				.filter((f) => f.endsWith('.json'))
				.sort()
		: [];
	for (const f of berkas) {
		const { meta, ...isi } = baca<BerkasIndikatorLengkap>(`${folder}/${f}`);
		if (`${meta.kode}.json` !== f)
			throw new Error(`${f}: meta.kode "${meta.kode}" tidak sama dengan nama berkas`);
		const hasil = await imporIndikator(db, meta, isi, `scripts/db_impor.ts (${f})`);
		console.log(`${meta.kode}: baru ${hasil.baru}, berubah ${hasil.berubah}, tetap ${hasil.tetap}`);
	}
} finally {
	await tutup();
}
