import { assets, immutable, prerendered } from '$app/manifest';
import { version } from '$app/env';

/*
 * Service worker untuk PWA.
 * - Aset build, berkas statis, dan semua halaman yang di-prerender disimpan saat pemasangan,
 *   jadi situs bisa dibuka tanpa internet.
 * - Halaman dimuat dari jaringan lebih dulu (data selalu terbaru), cadangannya salinan tersimpan.
 * - Rute yang bergantung pada sesi atau server tidak pernah disentuh.
 * - Tiap build punya nama cache sendiri; cache build lama dihapus saat versi baru aktif.
 */
const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `data-perwira-${version}`;
const OFFLINE = '/offline.html';
const TANPA_CACHE = ['/admin', '/akun', '/masuk', '/daftar', '/auth', '/api', '/keluar'];

// Jalur dari $app/manifest tanpa awalan "/" (relatif terhadap base); situs ini tidak memakai base path
const aset = new Set<string>(
	[...immutable, ...assets, ...prerendered].map((a) => `/${a.path}`).concat(OFFLINE)
);

sw.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([...aset])));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const kunci of await caches.keys()) {
				if (kunci !== CACHE) await caches.delete(kunci);
			}
			await sw.clients.claim();
		})()
	);
});

const cadangan = async (cache: Cache, path: string) =>
	(await cache.match(path)) ??
	(await cache.match(path.endsWith('/') ? path.slice(0, -1) || '/' : `${path}/`));

sw.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== sw.location.origin) return;
	if (TANPA_CACHE.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			const navigasi = req.mode === 'navigate';

			// Aset yang namanya memuat hash isi: aman diambil dari cache lebih dulu
			if (!navigasi && aset.has(url.pathname)) {
				const hit = await cache.match(url.pathname);
				if (hit) return hit;
			}

			try {
				const respons = await fetch(req);
				if (respons.ok && url.pathname.startsWith('/_app/immutable/')) {
					void cache.put(req, respons.clone());
				}
				return respons;
			} catch {
				const simpan = await cadangan(cache, url.pathname);
				if (simpan) return simpan;
				if (navigasi) {
					const offline = await cache.match(OFFLINE);
					if (offline) return offline;
				}
				return Response.error();
			}
		})()
	);
});
