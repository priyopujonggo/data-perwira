<script lang="ts">
	import { kecamatan, viewBox, warna } from '#lib/data/kecamatan';
	import { parallax } from '#lib/actions/parallax';

	const [, , W, H] = viewBox;
	const mx = W / 2;
	const my = H / 2;

	// Pseudo-acak berbenih: arah datang, rotasi, dan jeda tiap keping selalu sama antar-render
	const rnd = (i: number, s: number) => {
		const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
		return x - Math.floor(x);
	};
	// Tiap keping datang dari luar peta, searah centroid-nya dengan sedikit penyimpangan
	const keping = kecamatan.map((k, i) => {
		const sudut = Math.atan2(k.cy - my, k.cx - mx) + (rnd(i, 1) - 0.5) * 1.3;
		const jarak = 520 + rnd(i, 2) * 420;
		return {
			dx: Math.round(Math.cos(sudut) * jarak),
			dy: Math.round(Math.sin(sudut) * jarak),
			rot: Math.round((rnd(i, 3) - 0.5) * 100),
			jeda: (0.3 + rnd(i, 4) * 1.4).toFixed(2)
		};
	});
</script>

<!--
	Latar hero: 18 keping kecamatan terbang dari berbagai arah, menyatu jadi peta Purbalingga,
	bertahan sebentar, memudar, lalu mengulang dari awal (satu siklus 13 dtk, berulang terus).
-->
<div class="backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
	<div class="lapis" {@attach parallax({ kecepatan: 0.28, skala: 0.06 })}>
		<svg viewBox="0 0 {W} {H}" class="peta">
			{#each kecamatan as k, i (k.kode)}
				<path
					d={k.d}
					class="keping"
					style="--dx:{keping[i].dx}px;--dy:{keping[i].dy}px;--rot:{keping[i]
						.rot}deg;--jeda:{keping[i].jeda}s;--fill:{warna(k.rank)}"
				/>
			{/each}
		</svg>
	</div>
</div>

<style>
	.backdrop {
		/* memudar ke bawah supaya tidak menumpuk dengan peta interaktif di bawahnya */
		mask-image: linear-gradient(to bottom, #000 25%, transparent 62%);
	}
	.lapis {
		position: absolute;
		inset: 0;
		will-change: translate, scale;
		transform-origin: 72% 35%;
	}
	.peta {
		position: absolute;
		top: 5%;
		right: -2%;
		width: min(74vw, 860px);
		height: auto;
		overflow: visible;
	}
	.keping {
		fill: var(--fill);
		fill-opacity: 0.2;
		stroke: color-mix(in oklab, var(--t-ink) 28%, transparent);
		stroke-width: 2;
		stroke-linejoin: round;
		transform-box: fill-box;
		transform-origin: center;
		opacity: 0;
		/* siklus sama untuk semua keping; hanya jeda awalnya yang berbeda, jadi saat "bertahan" semuanya utuh */
		animation: rakit 13s linear var(--jeda) infinite;
	}
	@keyframes rakit {
		0% {
			transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(0.85);
			opacity: 0;
			animation-timing-function: cubic-bezier(0.16, 0.84, 0.3, 1);
		}
		30% {
			transform: none;
			opacity: 1;
		}
		70% {
			transform: none;
			opacity: 1;
			animation-timing-function: ease-in;
		}
		86% {
			transform: none;
			opacity: 0;
		}
		100% {
			transform: none;
			opacity: 0;
		}
	}
	@media (max-width: 767px) {
		.peta {
			right: -32%;
			top: 14%;
			width: 135vw;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.keping {
			animation: none;
			opacity: 0.8;
		}
	}
</style>
