<script lang="ts">
	import { kecamatan, viewBox, warna, fmt, type Kec } from '#lib/data/kecamatan';

	interface Props {
		selected: string;
		hovered?: string | null;
		onselect: (nama: string) => void;
		onhover?: (nama: string | null) => void;
		/** Peta baru dirakit setelah true (saat bagian ini masuk layar). */
		mulai: boolean;
		/** Tampilkan keterangan melayang di dekat kecamatan aktif (menggantikan label di dalam peta). */
		tooltip?: boolean;
	}
	let { selected, hovered = null, onselect, onhover, mulai, tooltip = false }: Props = $props();

	const [, , W, H] = viewBox;
	const mx = W / 2;
	const my = H / 2;
	const TEBAL = 16; // tebal balok (satuan viewBox)
	const ANGKAT = 14; // seberapa tinggi kecamatan aktif terangkat

	// Pseudo-acak berbenih supaya animasi konsisten antar-render
	const rnd = (i: number, s: number) => {
		const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
		return x - Math.floor(x);
	};

	// Setiap keping terbang dari luar sesuai arah centroid-nya, dengan sedikit rotasi
	const piece = (k: Kec, i: number) => {
		const ang = Math.atan2(k.cy - my, k.cx - mx) + (rnd(i, 1) - 0.5) * 0.9;
		const dist = 340 + rnd(i, 2) * 220;
		return {
			dx: Math.round(Math.cos(ang) * dist),
			dy: Math.round(Math.sin(ang) * dist),
			rot: Math.round((rnd(i, 3) - 0.5) * 70),
			delay: Math.round(60 + rnd(i, 4) * 520)
		};
	};
	const pieces = kecamatan.map(piece);
	const AKHIR = 520 + 60 + 1000; // ms sampai semua keping mendarat

	let terisi = $state(false);
	$effect(() => {
		terisi = false;
		if (!mulai) return;
		const t = setTimeout(() => (terisi = true), AKHIR);
		return () => clearTimeout(t);
	});

	const aktif = $derived(hovered ?? selected);
	const kAktif = $derived(kecamatan.find((k) => k.nama === aktif));
	const TINGGI = H + ANGKAT + TEBAL + 16;
	// posisi keterangan dalam persen kotak peta; di sisi kanan peta keterangan dibuka ke kiri
	const tip = $derived(
		kAktif
			? {
					x: (kAktif.cx / W) * 100,
					y: ((kAktif.cy + 8) / TINGGI) * 100,
					kiri: kAktif.cx / W > 0.55
				}
			: null
	);
	const langkah = [0, 0.25, 0.5, 0.75, 1].map((f) => -ANGKAT * f);
</script>

<div class="relative">
	<svg
		viewBox="0 {-ANGKAT - 8} {W} {TINGGI}"
		class="block h-auto w-full overflow-visible"
		role="group"
		aria-label="Peta 18 kecamatan Kabupaten Purbalingga. Pilih kecamatan untuk melihat kepadatannya."
	>
		{#if mulai}
			<!-- Sisi samping (balok), digambar lebih dulu supaya semua permukaan atas menutupinya -->
			<g>
				{#each kecamatan as k, i (k.kode)}
					<g transform="translate(0 {TEBAL})">
						<path
							d={k.d}
							class="piece sisi"
							style="--dx:{pieces[i].dx}px;--dy:{pieces[i].dy}px;--rot:{pieces[i]
								.rot}deg;--delay:{pieces[i].delay}ms;--fill:{warna(k.rank)}"
						/>
					</g>
				{/each}
			</g>
			<g>
				{#each kecamatan as k, i (k.kode)}
					<path
						d={k.d}
						class="piece atas {terisi ? 'terisi' : ''}"
						style="--dx:{pieces[i].dx}px;--dy:{pieces[i].dy}px;--rot:{pieces[i]
							.rot}deg;--delay:{pieces[i].delay}ms;--fill:{warna(k.rank)}"
					/>
				{/each}
			</g>
		{/if}

		<!-- Kecamatan aktif: balok terangkat, digambar di atas semua keping -->
		{#if kAktif && terisi}
			{#key kAktif.nama}
				<g pointer-events="none">
					<g transform="translate(0 {TEBAL})">
						<path d={kAktif.d} class="sorot-sisi" />
					</g>
					{#each langkah as dy (dy)}
						<path d={kAktif.d} class="sorot-sisi" transform="translate(0 {dy})" />
					{/each}
					<g transform="translate(0 {-ANGKAT})">
						<path d={kAktif.d} class="sorot-atas" />
						{#if !tooltip}
							<text x={kAktif.cx} y={kAktif.cy} text-anchor="middle" class="label">
								{kAktif.nama}
							</text>
						{/if}
					</g>
				</g>
			{/key}
		{/if}

		<!-- Lapisan sentuh: tidak ikut bergeser sehingga hover tidak berkedip saat keping terangkat -->
		{#each kecamatan as k (k.kode)}
			<path
				d={k.d}
				class={['hit', terisi && 'siap']}
				role="button"
				tabindex="0"
				aria-label="{k.nama}: {fmt(
					k.kepadatan
				)} jiwa per kilometer persegi, peringkat {k.rank} dari 18"
				aria-pressed={k.nama === selected}
				onclick={() => onselect(k.nama)}
				onkeydown={(e) =>
					(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onselect(k.nama))}
				onpointerenter={() => onhover?.(k.nama)}
				onpointerleave={() => onhover?.(null)}
				onfocus={() => onhover?.(k.nama)}
				onblur={() => onhover?.(null)}
			/>
		{/each}
	</svg>
	{#if tooltip && kAktif && tip && terisi}
		<div
			class="pointer-events-none absolute z-10 w-max rounded-xl border border-line bg-paper px-3 py-2 shadow-lg shadow-black/25 transition-[left,top] duration-150"
			style="left:{tip.x}%;top:{tip.y}%;transform:translate({tip.kiri
				? 'calc(-100% - 12px)'
				: '12px'},calc(-100% - 14px))"
			aria-hidden="true"
		>
			<p class="text-sm leading-tight font-bold">Kecamatan {kAktif.nama}</p>
			<p class="num mt-0.5 text-xs text-muted">{fmt(kAktif.kepadatan)} jiwa per km²</p>
		</div>
	{/if}
</div>

<style>
	.piece {
		stroke: var(--t-paper);
		stroke-width: 3;
		stroke-linejoin: round;
		transform-box: fill-box;
		transform-origin: center;
		animation: terbang 1000ms cubic-bezier(0.2, 0.9, 0.25, 1.15) var(--delay) backwards;
	}
	.atas {
		fill: var(--t-line);
		transition: fill 700ms ease;
	}
	.atas.terisi {
		fill: var(--fill);
	}
	.sisi {
		fill: color-mix(in oklab, var(--fill) 55%, black);
		stroke: color-mix(in oklab, var(--fill) 55%, black);
	}
	.sorot-sisi {
		fill: color-mix(in oklab, var(--t-signal) 55%, black);
		stroke: color-mix(in oklab, var(--t-signal) 55%, black);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.sorot-atas {
		fill: var(--t-signal);
		stroke: var(--t-paper);
		stroke-width: 3;
		stroke-linejoin: round;
		animation: naik 200ms ease-out backwards;
	}
	.hit {
		fill: transparent;
		stroke: none;
		cursor: pointer;
		pointer-events: none;
		outline: none;
	}
	.hit.siap {
		pointer-events: all;
	}
	.hit:focus-visible {
		stroke: var(--t-sun);
		stroke-width: 5;
		stroke-linejoin: round;
	}
	@keyframes terbang {
		from {
			transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(0.82);
			opacity: 0;
		}
		35% {
			opacity: 1;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}
	@keyframes naik {
		from {
			transform: translateY(14px);
		}
		to {
			transform: none;
		}
	}
	.label {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 34px;
		letter-spacing: -0.02em;
		fill: var(--t-ink);
		paint-order: stroke;
		stroke: var(--t-paper);
		stroke-width: 8px;
		stroke-linejoin: round;
	}
	@media (prefers-reduced-motion: reduce) {
		.piece,
		.sorot-atas {
			animation: none;
		}
		.atas {
			transition: none;
		}
	}
</style>
