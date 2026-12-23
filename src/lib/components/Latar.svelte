<!-- Latar halaman: pendar lembut + kisi titik yang hanya muncul di sekitar kursor. Warna ikut token tema. -->
<script lang="ts">
	let x = $state(-999);
	let y = $state(-999);
</script>

<svelte:window onpointermove={(e: PointerEvent) => ((x = e.clientX), (y = e.clientY))} />
<svelte:document onpointerleave={() => (x = y = -999)} onpointercancel={() => (x = y = -999)} />

<div
	class="latar pointer-events-none fixed inset-0 -z-20 overflow-hidden"
	style="--x:{x}px; --y:{y}px"
	aria-hidden="true"
>
	<i class="pendar" style="--w:var(--t-iris); top:-20vmax; left:-10vmax"></i>
	<i class="pendar" style="--w:var(--t-signal); top:30vh; left:35vw; animation-delay:-9s"></i>
	<i class="pendar" style="--w:var(--t-cobalt); right:-15vmax; bottom:-20vmax; animation-delay:-18s"
	></i>
	<i class="titik sorot"></i>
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
	.titik {
		position: absolute;
		inset: 0;
		background-image: radial-gradient(var(--c) 1.4px, transparent 1.8px);
		background-size: 24px 24px;
	}
	.sorot {
		--c: var(--t-signal);
		mask-image: radial-gradient(180px at var(--x) var(--y), #000, transparent);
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
		.sorot {
			display: none;
		}
	}
</style>
