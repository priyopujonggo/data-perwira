#!/usr/bin/env node
/**
 * Ekspor kartu bagikan 1080x1350 (rasio 4:5) semua kecamatan jadi PNG.
 *
 *   npm i -D puppeteer            # sekali saja (mengunduh Chrome)
 *   npm run build
 *   node scripts/ekspor_kartu.mjs [--jenis kepadatan|tumbuh] [--tema malam] [--keluar kartu] [--hanya purbalingga,kalimanah]
 *
 * Skrip menjalankan `vite preview` sendiri. Bila sudah ada server, beri URL=http://localhost:4173.
 * Tanpa `puppeteer`, pakai `puppeteer-core` + CHROME_PATH=/jalur/ke/chrome.
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => {
	const i = process.argv.indexOf(`--${n}`);
	return i > -1 ? process.argv[i + 1] : d;
};
const tema = arg('tema', 'malam');
const jenis = arg('jenis', 'kepadatan'); // kepadatan | tumbuh
const rute = jenis === 'tumbuh' ? 'kartu/tumbuh' : 'kartu';
const keluar = join(akar, arg('keluar', jenis === 'tumbuh' ? 'kartu-tumbuh' : 'kartu'));
const hanya = arg('hanya', '')?.split(',').filter(Boolean);

let puppeteer;
try {
	puppeteer = (await import('puppeteer')).default;
} catch {
	try {
		puppeteer = (await import('puppeteer-core')).default;
	} catch {
		console.error('Pasang dulu: npm i -D puppeteer');
		process.exit(1);
	}
}

const peta = JSON.parse(await readFile(join(akar, 'src/lib/data/peta.json'), 'utf8'));
// Harus sama dengan slugify() di src/lib/data/kecamatan.ts
const slugs = peta.kecamatan
	.map((k) => k.nama.toLowerCase().trim().replace(/\s+/g, '-'))
	.filter((s) => !hanya.length || hanya.includes(s));

let server;
let url = process.env.URL;
if (!url) {
	const port = 4179;
	url = `http://localhost:${port}`;
	server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], {
		cwd: akar,
		stdio: 'ignore',
		shell: process.platform === 'win32'
	});
	for (let i = 0; i < 60; i++) {
		try {
			if ((await fetch(url)).ok) break;
		} catch {
			// server belum siap, coba lagi
		}
		await new Promise((r) => setTimeout(r, 500));
	}
}

await mkdir(keluar, { recursive: true });
const browser = await puppeteer.launch({
	headless: true,
	executablePath: process.env.CHROME_PATH || undefined,
	args: ['--no-sandbox']
});
try {
	const page = await browser.newPage();
	await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 1 });
	await page.evaluateOnNewDocument((t) => localStorage.setItem('theme', t), tema);
	for (const slug of slugs) {
		await page.goto(`${url}/${rute}/${slug}`, { waitUntil: 'networkidle0' });
		await page.evaluate(() => document.fonts.ready);
		const kartu = await page.$('#kartu');
		const file = join(keluar, `${slug}.png`);
		await kartu.screenshot({ path: file });
		console.log('✓', file);
	}
} finally {
	await browser.close();
	server?.kill();
}
