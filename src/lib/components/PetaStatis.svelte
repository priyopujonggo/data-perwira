<script lang="ts">
	import { kecamatan, viewBox, warna } from '#lib/data/kecamatan';

	// Peta diam (tanpa animasi/interaksi) untuk kartu bagikan: balok berekstrusi, kecamatan terpilih terangkat.
	let {
		selected,
		tebal = 16,
		angkat = 20,
		label = true,
		isi = false
	}: {
		selected: string;
		tebal?: number;
		angkat?: number;
		label?: boolean;
		isi?: boolean;
	} = $props();
	const [, , W, H] = viewBox;
	const aktif = $derived(kecamatan.find((k) => k.nama === selected));
	const langkah = $derived([0, 0.25, 0.5, 0.75, 1].map((f) => -angkat * f));
</script>

<svg
	viewBox="0 {-angkat - 8} {W} {H + angkat + tebal + 16}"
	class={isi ? 'block size-full overflow-visible' : 'block h-auto w-full overflow-visible'}
	role="img"
	aria-label="Peta Kabupaten Purbalingga dengan Kecamatan {selected} disorot"
>
	<g>
		{#each kecamatan as k (k.kode)}
			<g transform="translate(0 {tebal})">
				<path d={k.d} class="sisi" style="--fill:{warna(k.rank)}" />
			</g>
		{/each}
	</g>
	<g>
		{#each kecamatan as k (k.kode)}
			<path d={k.d} class="atas" style="--fill:{warna(k.rank)}" />
		{/each}
	</g>
	{#if aktif}
		<g transform="translate(0 {tebal})"><path d={aktif.d} class="sorot-sisi" /></g>
		{#each langkah as dy (dy)}
			<path d={aktif.d} class="sorot-sisi" transform="translate(0 {dy})" />
		{/each}
		<g transform="translate(0 {-angkat})">
			<path d={aktif.d} class="sorot-atas" />
			{#if label}
				<text x={aktif.cx} y={aktif.cy} text-anchor="middle" class="label">{aktif.nama}</text>
			{/if}
		</g>
	{/if}
</svg>

<style>
	path {
		stroke-linejoin: round;
	}
	.atas {
		fill: var(--fill);
		stroke: var(--t-paper);
		stroke-width: 3;
	}
	.sisi {
		fill: color-mix(in oklab, var(--fill) 55%, black);
		stroke: color-mix(in oklab, var(--fill) 55%, black);
		stroke-width: 3;
	}
	.sorot-sisi {
		fill: color-mix(in oklab, var(--t-signal) 55%, black);
		stroke: color-mix(in oklab, var(--t-signal) 55%, black);
		stroke-width: 2;
	}
	.sorot-atas {
		fill: var(--t-signal);
		stroke: var(--t-paper);
		stroke-width: 3;
	}
	.label {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 36px;
		letter-spacing: -0.02em;
		fill: var(--t-ink);
		paint-order: stroke;
		stroke: var(--t-paper);
		stroke-width: 8px;
		stroke-linejoin: round;
	}
</style>
