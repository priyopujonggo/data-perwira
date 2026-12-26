/**
 * Latar bergaya peta untuk kartu peta: garis kontur, sungai, dan jalan yang DIBANGKITKAN secara
 * acak-tetap (seed sama = hasil sama). Ini hiasan visual, bukan data geografis Purbalingga.
 */
const UKURAN = 800;

const prng = (seed: number) => () => {
	seed |= 0;
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const halus = (t: number) => t * t * (3 - 2 * t);

/** Derau nilai (value noise) berlapis; hasil kira-kira 0..1. */
const buatDerau = (acak: () => number) => {
	const N = 64;
	const kisi = Array.from({ length: N * N }, acak);
	const nilai = (x: number, y: number) => {
		const xi = Math.floor(x);
		const yi = Math.floor(y);
		const fx = halus(x - xi);
		const fy = halus(y - yi);
		const g = (a: number, b: number) => kisi[(((b % N) + N) % N) * N + (((a % N) + N) % N)];
		const atas = g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx;
		const bawah = g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx;
		return atas * (1 - fy) + bawah * fy;
	};
	return (x: number, y: number) =>
		nilai(x, y) * 0.6 +
		nilai(x * 2.1 + 7, y * 2.1 + 3) * 0.28 +
		nilai(x * 4.3 + 1, y * 4.3 + 9) * 0.12;
};

const kontur = (acak: () => number, aras: number[]): string => {
	const G = 56;
	const f = buatDerau(acak);
	const skala = 3.2 / G;
	const h: number[][] = Array.from({ length: G + 1 }, (_, j) =>
		Array.from({ length: G + 1 }, (_, i) => f(i * skala, j * skala))
	);
	const sel = UKURAN / G;
	const f1 = (n: number) => Math.round(n * 10) / 10;
	let d = '';
	for (const L of aras) {
		for (let j = 0; j < G; j++) {
			for (let i = 0; i < G; i++) {
				const a = h[j][i];
				const b = h[j][i + 1];
				const c = h[j + 1][i + 1];
				const e = h[j + 1][i];
				const kode = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (e > L ? 1 : 0);
				if (kode === 0 || kode === 15) continue;
				const x0 = i * sel;
				const y0 = j * sel;
				const t = (p: number, q: number) => (L - p) / (q - p);
				const atas: [number, number] = [x0 + t(a, b) * sel, y0];
				const kanan: [number, number] = [x0 + sel, y0 + t(b, c) * sel];
				const bwh: [number, number] = [x0 + t(e, c) * sel, y0 + sel];
				const kiri: [number, number] = [x0, y0 + t(a, e) * sel];
				const ruas: [[number, number], [number, number]][] = [];
				switch (kode) {
					case 1:
					case 14:
						ruas.push([kiri, bwh]);
						break;
					case 2:
					case 13:
						ruas.push([bwh, kanan]);
						break;
					case 3:
					case 12:
						ruas.push([kiri, kanan]);
						break;
					case 4:
					case 11:
						ruas.push([atas, kanan]);
						break;
					case 5:
						ruas.push([kiri, atas], [bwh, kanan]);
						break;
					case 10:
						ruas.push([kiri, bwh], [atas, kanan]);
						break;
					case 6:
					case 9:
						ruas.push([atas, bwh]);
						break;
					case 7:
					case 8:
						ruas.push([kiri, atas]);
						break;
				}
				for (const [p, q] of ruas) d += `M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}`;
			}
		}
	}
	return d;
};

/** Jalan/sungai: jalan acak dengan arah yang berbelok pelan, dihaluskan jadi kurva. */
const lintasan = (acak: () => number, belok: number, langkah: number, jumlah: number): string => {
	const sisi = Math.floor(acak() * 4);
	const u = acak() * UKURAN;
	let [x, y, arah] =
		sisi === 0
			? [u, -20, Math.PI / 2]
			: sisi === 1
				? [UKURAN + 20, u, Math.PI]
				: sisi === 2
					? [u, UKURAN + 20, -Math.PI / 2]
					: [-20, u, 0];
	arah += (acak() - 0.5) * 0.9;
	const titik: [number, number][] = [[x, y]];
	for (let n = 0; n < jumlah; n++) {
		arah += (acak() - 0.5) * belok;
		x += Math.cos(arah) * langkah;
		y += Math.sin(arah) * langkah;
		titik.push([x, y]);
	}
	let d = `M${titik[0][0].toFixed(1)} ${titik[0][1].toFixed(1)}`;
	for (let i = 0; i < titik.length - 1; i++) {
		const p0 = titik[Math.max(0, i - 1)];
		const p1 = titik[i];
		const p2 = titik[i + 1];
		const p3 = titik[Math.min(titik.length - 1, i + 2)];
		const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
		const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
		d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
	}
	return d;
};

const acak = prng(33034);
export const latarPeta = {
	ukuran: UKURAN,
	kontur: kontur(acak, [0.34, 0.4, 0.46, 0.52, 0.58, 0.64]),
	sungai: [lintasan(acak, 1.1, 34, 30), lintasan(acak, 1.1, 34, 30)],
	jalanUtama: [lintasan(acak, 0.45, 40, 26), lintasan(acak, 0.45, 40, 26)],
	jalanKecil: Array.from({ length: 7 }, () => lintasan(acak, 0.8, 30, 24))
};
