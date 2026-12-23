/**
 * Menulis ulang berkas data dari database (sumber kebenaran), sebelum build.
 *   bun run db:ekspor           tulis penduduk.json + src/lib/data/indikator/*.json
 *   bun run db:ekspor --cek     hanya bandingkan; keluar dengan kode 1 bila ada berkas yang berbeda dari DB
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
	daftarIndikatorTambahan,
	eksporBerkasLengkap,
	eksporIndikator
} from '../src/lib/server/db/impor';
import { buatKlien, urlDariEnv } from '../src/lib/server/db/klien';

const cek = process.argv.includes('--cek');
const FOLDER = 'src/lib/data/indikator';
const json = (x: unknown) => JSON.stringify(x, null, '\t') + '\n';

const { db, tutup } = buatKlien(urlDariEnv());
try {
	const tujuan: { berkas: string; teks: string }[] = [
		{ berkas: 'src/lib/data/penduduk.json', teks: json(await eksporIndikator(db, 'penduduk')) }
	];
	for (const kode of await daftarIndikatorTambahan(db)) {
		tujuan.push({
			berkas: `${FOLDER}/${kode}.json`,
			teks: json(await eksporBerkasLengkap(db, kode))
		});
	}

	let beda = 0;
	for (const { berkas, teks } of tujuan) {
		if (cek) {
			const sama = existsSync(berkas) && readFileSync(berkas, 'utf8') === teks;
			console.log(`${berkas}: ${sama ? 'sama dengan database' : 'BERBEDA dari database'}`);
			if (!sama) beda++;
		} else {
			mkdirSync(FOLDER, { recursive: true });
			writeFileSync(berkas, teks);
			console.log(`Ditulis: ${berkas}`);
		}
	}
	if (cek) process.exitCode = beda ? 1 : 0;
} finally {
	await tutup();
}
