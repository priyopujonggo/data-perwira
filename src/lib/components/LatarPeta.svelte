<script lang="ts">
	import { latarPeta as p } from '#lib/peta-latar';
</script>

<!-- Hiasan bergaya peta (kontur, sungai, jalan) — dibangkitkan, bukan data geografis -->
<svg
	viewBox="0 0 {p.ukuran} {p.ukuran}"
	preserveAspectRatio="xMidYMid slice"
	class="pointer-events-none absolute inset-0 size-full text-ink"
	aria-hidden="true"
>
	<path d={p.kontur} fill="none" stroke="currentColor" stroke-width="1" opacity="0.1" />
	{#each p.sungai as d (d)}
		<path
			{d}
			fill="none"
			stroke="var(--t-cobalt)"
			stroke-width="2.4"
			opacity="0.4"
			stroke-linecap="round"
		/>
	{/each}
	{#each p.jalanKecil as d (d)}
		<path
			{d}
			fill="none"
			stroke="currentColor"
			stroke-width="1.1"
			opacity="0.16"
			stroke-linecap="round"
		/>
	{/each}
	{#each p.jalanUtama as d (d)}
		<path
			{d}
			fill="none"
			stroke="currentColor"
			stroke-width="2.2"
			opacity="0.26"
			stroke-linecap="round"
		/>
	{/each}
</svg>
