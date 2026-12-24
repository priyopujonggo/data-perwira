import { existsSync, readFileSync } from 'node:fs';

let dariBerkas: Record<string, string> | undefined;

/** Membaca .env di folder kerja. Server produksi biasanya sudah punya process.env, ini hanya cadangan (mis. `vite dev`). */
function bacaBerkas(): Record<string, string> {
	if (dariBerkas) return dariBerkas;
	dariBerkas = {};
	if (existsSync('.env')) {
		for (const baris of readFileSync('.env', 'utf8').split(/\r?\n/)) {
			const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i.exec(baris);
			if (!m || baris.trimStart().startsWith('#')) continue;
			dariBerkas[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
		}
	}
	return dariBerkas;
}

/** Nilai variabel lingkungan; string kosong dianggap tidak di-set. */
export function ambilEnv(nama: string): string | undefined {
	const v = process.env[nama]?.trim() || bacaBerkas()[nama]?.trim();
	return v || undefined;
}
