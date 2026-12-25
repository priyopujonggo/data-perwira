<!-- Latar halaman: pendar lembut + hujan angka biner (0 dan 1) yang menyala di sekitar kursor.
     Warna ikut token tema; kanvas hanya menggambar sel di sekitar kursor, jadi ringan. -->
<script lang="ts">
	import { onMount } from 'svelte';

	let kanvas: HTMLCanvasElement;

	const SEL = 22; // ukuran sel (px)
	const JARI = 190; // jari-jari sorotan (px)
	const PUDAR = 0.035; // pengurangan intensitas per frame (jejak kursor)
	const GANTI_MS = 520; // seberapa sering sebuah angka bisa berganti

	// Hash murah supaya angka tiap sel stabil lalu berganti perlahan, bukan berkedip acak
	const hash = (a: number, b: number) => {
		const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
		return x - Math.floor(x);
	};

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const ctx = kanvas.getContext('2d');
		if (!ctx) return;

		let lebar = 0;
		let tinggi = 0;
		let dpr = 1;
		const ukur = () => {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			lebar = window.innerWidth;
			tinggi = window.innerHeight;
			kanvas.width = Math.round(lebar * dpr);
			kanvas.height = Math.round(tinggi * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};
		ukur();

		const sel = new Map<number, number>(); // kunci sel -> intensitas 0..1
		const lebarKisi = () => Math.ceil(lebar / SEL) + 2;
		let px = -9999;
		let py = -9999;
		let raf = 0;
		let warna = '';
		let cekWarna = 0;

		const ambilWarna = () => (warna = getComputedStyle(kanvas).color);

		const frame = (t: number) => {
			raf = 0;
			if (t - cekWarna > 600) {
				ambilWarna(); // ikut berubah saat tema diganti
				cekWarna = t;
			}
			// Sorot sel di sekitar kursor
			if (px > -999) {
				const kolom = lebarKisi();
				const c0 = Math.max(0, Math.floor((px - JARI) / SEL));
				const c1 = Math.floor((px + JARI) / SEL);
				const r0 = Math.max(0, Math.floor((py - JARI) / SEL));
				const r1 = Math.floor((py + JARI) / SEL);
				for (let r = r0; r <= r1; r++) {
					for (let c = c0; c <= c1; c++) {
						const d = Math.hypot((c + 0.5) * SEL - px, (r + 0.5) * SEL - py);
						if (d > JARI) continue;
						const v = (1 - d / JARI) ** 1.1;
						const k = r * kolom + c;
						if (v > (sel.get(k) ?? 0)) sel.set(k, v);
					}
				}
			}

			ctx.clearRect(0, 0, lebar, tinggi);
			ctx.font = `700 ${SEL - 8}px ui-monospace, "JetBrains Mono", Menlo, monospace`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillStyle = warna;
			const kolom = lebarKisi();
			for (const [k, v] of sel) {
				const c = k % kolom;
				const r = (k - c) / kolom;
				const fase = Math.floor(t / GANTI_MS + hash(c, r) * 9);
				const angka = hash(c + fase * 0.37, r - fase * 0.11) > 0.5 ? '1' : '0';
				ctx.globalAlpha = Math.min(0.85, v * 0.95);
				ctx.fillText(angka, c * SEL + SEL / 2, r * SEL + SEL / 2);
				const baru = v - PUDAR;
				if (baru <= 0.02) sel.delete(k);
				else sel.set(k, baru);
			}
			ctx.globalAlpha = 1;

			// Terus berjalan selama ada jejak atau kursor masih di dalam halaman
			if (sel.size > 0 || px > -999) raf = requestAnimationFrame(frame);
		};
		const bangunkan = () => {
			if (!raf) raf = requestAnimationFrame(frame);
		};

		const gerak = (e: PointerEvent) => {
			px = e.clientX;
			py = e.clientY;
			bangunkan();
		};
		const keluar = () => (px = py = -9999);
		const ubahUkuran = () => {
			ukur();
			sel.clear();
		};

		window.addEventListener('pointermove', gerak, { passive: true });
		document.addEventListener('pointerleave', keluar);
		window.addEventListener('blur', keluar);
		window.addEventListener('resize', ubahUkuran);
		ambilWarna();
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('pointermove', gerak);
			document.removeEventListener('pointerleave', keluar);
			window.removeEventListener('blur', keluar);
			window.removeEventListener('resize', ubahUkuran);
		};
	});
</script>

<div class="latar pointer-events-none fixed inset-0 -z-20 overflow-hidden" aria-hidden="true">
	<i class="pendar" style="--w:var(--t-iris); top:-20vmax; left:-10vmax"></i>
	<i class="pendar" style="--w:var(--t-signal); top:30vh; left:35vw; animation-delay:-9s"></i>
	<i class="pendar" style="--w:var(--t-cobalt); right:-15vmax; bottom:-20vmax; animation-delay:-18s"
	></i>
	<canvas bind:this={kanvas} class="absolute inset-0 size-full text-signal"></canvas>
</div>

<style>
	.pendar {
		position: absolute;
		width: 60vmax;
		height: 60vmax;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--w) 16%, transparent),
			transparent
		);
		animation: hanyut 27s ease-in-out infinite alternate;
	}
	@keyframes hanyut {
		to {
			translate: 8vw 10vh;
			scale: 1.2;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pendar {
			animation: none;
		}
	}
</style>
