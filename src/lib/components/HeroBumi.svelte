<script lang="ts">
	/* eslint-disable svelte/prefer-svelte-reactivity -- struktur lokal sekali pakai, bukan state reaktif */
	import { onMount } from 'svelte';
	import bumi from '#lib/data/bumi.json';
	import { kecamatan, viewBox } from '#lib/data/kecamatan';

	// tempat: elemen yang menandai di mana peta Purbalingga harus berhenti (tengahnya) dan seberapa besar
	let { onselesai, tempat }: { onselesai?: () => void; tempat?: HTMLElement | null } = $props();
	const dataBumi = bumi;
	const [, , W, H] = viewBox;
	// pusat & lebar Purbalingga (derajat, perkiraan) untuk menempelkan peta ke bola dunia
	const LON = 109.38,
		LAT = -7.36,
		LEBAR = 0.41;
	const RAD = Math.PI / 180;
	const SELESAI = 11.5; // detik; animasi berhenti di sini, saat keping sudah terangkat
	let kanvas: HTMLCanvasElement;

	// warna lembut ala peta administrasi; sengaja tetap, tidak ikut tema
	const PALET = ['#f6b8c4', '#fbe38e', '#b9dfa0', '#f8c291', '#cdb8e8', '#a8dcd1'];

	const halus = (a: number, b: number, t: number) => {
		const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
		return x * x * (3 - 2 * x);
	};

	onMount(() => {
		const c = kanvas.getContext('2d')!;
		const bentuk = kecamatan.map((k) => new Path2D(k.d));

		// garis luar kabupaten: sisi yang hanya dimiliki satu kecamatan, disambung jadi satu lingkar
		const sisi = new Map<string, [string, string]>();
		for (const k of kecamatan)
			for (const ring of k.d.split('Z').filter(Boolean)) {
				const p = ring.slice(1).split('L');
				p.forEach((a, i) => {
					const b = p[(i + 1) % p.length];
					const kunci = a < b ? `${a} ${b}` : `${b} ${a}`;
					if (!sisi.delete(kunci)) sisi.set(kunci, [a, b]);
				});
			}
		const tetangga = new Map<string, string[]>();
		for (const [a, b] of sisi.values()) {
			tetangga.set(a, [...(tetangga.get(a) ?? []), b]);
			tetangga.set(b, [...(tetangga.get(b) ?? []), a]);
		}
		let lingkar: string[] = [];
		const sudah = new Set<string>();
		for (const awal of tetangga.keys()) {
			const jalur: string[] = [];
			for (let t: string | undefined = awal; t && !sudah.has(t);) {
				sudah.add(t);
				jalur.push(t);
				t = tetangga.get(t)!.find((n) => !sudah.has(n));
			}
			if (jalur.length > lingkar.length) lingkar = jalur;
		}
		// kecamatan yang berbagi garis batas tidak boleh berwarna sama
		const titik = kecamatan.map((k) => new Set(k.d.split(/[MLZ]/).filter(Boolean)));
		const tetanggaan = titik.map((a, i) =>
			titik.flatMap((b, j) => (i !== j && [...a].filter((v) => b.has(v)).length > 1 ? [j] : []))
		);
		const isiKec: number[] = [];
		const dipakai = PALET.map(() => 0);
		// yang tetangganya paling banyak diwarnai dulu; pilih warna bebas yang paling jarang dipakai
		for (const i of [...titik.keys()].sort((a, b) => tetanggaan[b].length - tetanggaan[a].length)) {
			const bebas = [...PALET.keys()].filter((n) => !tetanggaan[i].some((j) => isiKec[j] === n));
			const pilih = bebas.sort((a, b) => dipakai[a] - dipakai[b])[0] ?? 0;
			isiKec[i] = pilih;
			dipakai[pilih]++;
		}
		const luar = new Path2D(`M${lingkar.join('L')}Z`);
		const keliling = lingkar.reduce((total, a, i) => {
			const [x1, y1] = a.split(',').map(Number);
			const [x2, y2] = lingkar[(i + 1) % lingkar.length].split(',').map(Number);
			return total + Math.hypot(x2 - x1, y2 - y1);
		}, 0);
		let w = 0;
		let h = 0;
		let warna: Record<string, string> = {};

		const bacaTema = () => {
			const s = getComputedStyle(document.documentElement);
			for (const n of ['paper', 'surface', 'ink', 'muted', 'line', 'signal', 'cobalt', 'iris'])
				warna[n] = s.getPropertyValue(`--t-${n}`).trim();
		};

		function gambar(t: number) {
			if (!w) return;
			// 0–2 bumi berputar · 2–7.5 mendekat ke Jawa Tengah · 7.6–9.6 peta dipotong · 9.6–10.8 terangkat
			const zoom = halus(2, 7.5, t);
			const potong = halus(7.6, 9.6, t);
			const angkat = halus(9.6, 10.8, t);
			// posisi akhir peta: tengah elemen penanda bila ada, kalau tidak pakai perkiraan dari ukuran kanvas
			let ox = w * (w < 768 ? 0.5 : 0.68);
			let oy = h * (w < 768 ? 0.6 : 0.5);
			let lebarAkhir = Math.min(w * (w < 768 ? 0.6 : 0.3), h * 0.5);
			if (tempat) {
				const rt = tempat.getBoundingClientRect();
				const rk = kanvas.getBoundingClientRect();
				ox = rt.left - rk.left + rt.width / 2;
				oy = rt.top - rk.top + rt.height / 2;
				lebarAkhir = Math.min(rt.width * 0.8, rt.height * 0.92);
			}
			const r0 = Math.min(w * 0.46, h * 0.44, ox, w - ox);
			const r1 = lebarAkhir / (LEBAR * RAD);
			const R = r0 * Math.pow(r1 / r0, zoom);
			const arah = halus(0, 3.5, t);
			const lon0 = 20 + (LON - 20) * arah;
			const lat0 = 12 + (LAT - 12) * arah;
			const s0 = Math.sin(lat0 * RAD),
				c0 = Math.cos(lat0 * RAD);

			const proyeksi = (lon: number, lat: number): [number, number, boolean] => {
				const dl = (lon - lon0) * RAD,
					sf = Math.sin(lat * RAD),
					cf = Math.cos(lat * RAD);
				let x = cf * Math.sin(dl);
				let y = c0 * sf - s0 * cf * Math.cos(dl);
				const depan = s0 * sf + c0 * cf * Math.cos(dl) >= 0;
				if (!depan) {
					const n = Math.hypot(x, y) || 1; // titik di belakang ditempel ke tepi bola
					x /= n;
					y /= n;
				}
				return [ox + x * R, oy - y * R, depan];
			};
			const garis = (titik: number[][]) => {
				const p = titik.map(([a, b]) => proyeksi(a, b));
				if (!p.some((q) => q[2])) return;
				p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
				c.closePath();
			};

			c.clearRect(0, 0, w, h);
			// samudra
			c.beginPath();
			c.arc(ox, oy, R, 0, Math.PI * 2);
			c.fillStyle = warna.surface;
			c.fill();
			c.globalAlpha = 0.14;
			c.fillStyle = warna.cobalt;
			c.fill();
			// garis lintang-bujur, hanya saat masih jauh
			c.globalAlpha = 0.35 * (1 - halus(0, 0.3, zoom));
			c.strokeStyle = warna.muted;
			c.lineWidth = 0.6;
			if (c.globalAlpha > 0.01) {
				const jalur = (f: (v: number) => [number, number], dari: number, ke: number) => {
					c.beginPath();
					let putus = true;
					for (let v = dari; v <= ke; v += 5) {
						const [x, y, d] = proyeksi(...f(v));
						if (d) {
							if (putus) c.moveTo(x, y);
							else c.lineTo(x, y);
						}
						putus = !d;
					}
					c.stroke();
				};
				for (let lon = -180; lon < 180; lon += 30) jalur((v) => [lon, v], -80, 80);
				for (let lat = -60; lat <= 60; lat += 30) jalur((v) => [v, lat], -180, 180);
			}
			// daratan: detail rendah saat jauh, detail Nusantara saat dekat
			c.globalAlpha = 0.5 - 0.2 * halus(0.7, 1, zoom);
			c.fillStyle = warna.cobalt;
			c.beginPath();
			for (const ring of zoom < 0.25 ? dataBumi.dunia : zoom < 0.6 ? dataBumi.nusa : dataBumi.jawa)
				garis(ring);
			c.fill();
			c.globalAlpha = 1;

			// sinyal di Purbalingga, terus berdenyut sampai kepingnya muncul
			const [px, py, tampak] = proyeksi(LON, LAT);
			if (tampak && t < 9.8) {
				const denyut = (t * 0.9) % 1;
				c.strokeStyle = warna.signal;
				c.lineWidth = 2;
				c.globalAlpha = (1 - denyut) * (1 - halus(9.3, 9.8, t));
				c.beginPath();
				c.arc(px, py, 4 + denyut * 22, 0, Math.PI * 2);
				c.stroke();
				c.globalAlpha = 1;
			}

			// Purbalingga: garis potong menelusuri batas, lalu kepingnya terangkat dari pulau Jawa
			const lebar = R * LEBAR * RAD;
			if (lebar < 6) return;
			const sk = lebar / W;
			c.save();
			c.translate(px, py);
			c.scale(sk, sk);
			c.translate(-W / 2, -H / 2);
			c.lineJoin = 'round';
			const muncul = halus(6, 40, lebar);
			// lubang bekas potongan
			c.globalAlpha = muncul * halus(9.4, 9.8, t);
			c.fillStyle = warna.paper;
			c.fill(luar);
			const naik = angkat * 150;
			const badan = (dy: number, isi: string, gelap: number) => {
				c.save();
				c.translate(angkat * 40, -dy);
				c.fillStyle = isi;
				c.fill(luar);
				c.fillStyle = `rgba(0,0,0,${gelap})`;
				c.fill(luar);
				c.restore();
			};
			c.globalAlpha = muncul * halus(9.3, 9.8, t);
			for (let n = 0; n <= 14; n++) badan(naik - (14 - n) * 4 * angkat, warna.signal, 0.45);
			badan(naik, warna.signal, 0);
			c.translate(angkat * 40, -naik);
			// permukaan keping: satu warna per kecamatan, dengan garis batas tipis
			c.strokeStyle = '#4a4038';
			c.lineWidth = 1.2 / sk;
			bentuk.forEach((b, i) => {
				c.fillStyle = PALET[isiKec[i]];
				c.fill(b);
				c.stroke(b);
			});
			// garis potong
			if (potong > 0) {
				c.globalAlpha = muncul;
				c.strokeStyle = warna.ink;
				c.lineWidth = 3 / sk;
				c.setLineDash([keliling * potong, keliling]);
				c.stroke(luar);
				c.setLineDash([]);
			}
			c.restore();
		}

		const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (diam) queueMicrotask(() => onselesai?.());
		let raf = 0;
		let waktu = diam ? SELESAI : 0;
		let lalu = 0;
		let kabar = false;
		const selesai = () => {
			if (kabar) return;
			kabar = true;
			onselesai?.();
		};
		const putar = (kini: number) => {
			waktu = Math.min(SELESAI, waktu + Math.min(0.05, (kini - (lalu || kini)) / 1000));
			lalu = kini;
			gambar(waktu);
			if (waktu < SELESAI) raf = requestAnimationFrame(putar);
			else selesai();
		};
		const ukur = new ResizeObserver(() => {
			w = kanvas.clientWidth;
			h = kanvas.clientHeight;
			const dpr = Math.min(2, devicePixelRatio);
			kanvas.width = w * dpr;
			kanvas.height = h * dpr;
			c.setTransform(dpr, 0, 0, dpr, 0, 0);
			gambar(waktu);
		});
		// berhenti saat tidak terlihat supaya hemat baterai
		// Bila pembaca sudah menggulir meninggalkan pembuka, animasi dianggap selesai (langsung ke
		// keadaan akhir) supaya bagian berikutnya tidak menunggu animasi yang tak terlihat.
		const lihat = new IntersectionObserver(
			([e]) => {
				cancelAnimationFrame(raf);
				lalu = 0;
				if (e.intersectionRatio < 0.15) {
					waktu = SELESAI;
					gambar(waktu);
					selesai();
				} else if (waktu < SELESAI) raf = requestAnimationFrame(putar);
			},
			{ threshold: [0, 0.15] }
		);
		const tema = new MutationObserver(() => {
			bacaTema();
			gambar(waktu);
		});
		bacaTema();
		tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
		ukur.observe(kanvas);
		lihat.observe(kanvas);
		return () => {
			cancelAnimationFrame(raf);
			ukur.disconnect();
			lihat.disconnect();
			tema.disconnect();
		};
	});
</script>

<canvas
	bind:this={kanvas}
	class="latar-bumi pointer-events-none absolute inset-x-0 top-0 -z-10 h-full w-full"
	aria-hidden="true"
></canvas>

<style>
	/* memudar ke bawah; di layar lebar sisi kiri diredam supaya teks terbaca */
	.latar-bumi {
		mask-image:
			linear-gradient(to bottom, #000 70%, transparent),
			linear-gradient(to right, rgb(0 0 0 / 0.25) 20%, #000 60%);
		mask-composite: intersect;
	}
	@media (max-width: 767px) {
		.latar-bumi {
			opacity: 0.9;
			mask-image: linear-gradient(to bottom, #000 82%, transparent);
		}
	}
</style>
