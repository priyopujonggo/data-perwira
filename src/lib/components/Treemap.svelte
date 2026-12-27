<script lang="ts">
	import { kecamatan, fmt, totalPenduduk } from '#lib/data/kecamatan';
	import { squarify } from '#lib/treemap';

	interface Props {
		selected: string;
		hovered?: string | null;
		onselect: (nama: string) => void;
		onhover?: (nama: string | null) => void;
	}
	let { selected, hovered = null, onselect, onhover }: Props = $props();

	const W = 100;
	const H = 62;
	// Luas ubin sebanding dengan jumlah penduduk
	const ubin = squarify(
		kecamatan.map((k) => ({ ...k, value: k.penduduk })),
		W,
		H
	);
</script>

<div
	class="relative w-full"
	style="aspect-ratio: {W} / {H}"
	role="group"
	aria-label="Treemap penduduk per kecamatan, luas ubin sebanding dengan jumlah penduduk"
>
	{#each ubin as u (u.kode)}
		{const aktif = $derived(u.nama === (hovered ?? selected))}
		{const besar = $derived(u.w * u.h > 420)}
		{const sedang = $derived(u.w * u.h > 120)}
		<button
			type="button"
			class={['ubin', aktif && 'aktif']}
			style="left:{(u.x / W) * 100}%;top:{(u.y / H) * 100}%;width:{(u.w / W) * 100}%;height:{(u.h /
				H) *
				100}%"
			aria-label="{u.nama}: {fmt(u.penduduk)} penduduk, {fmt(
				(u.penduduk / totalPenduduk) * 100,
				1
			)} persen"
			aria-pressed={u.nama === selected}
			onclick={() => onselect(u.nama)}
			onpointerenter={() => onhover?.(u.nama)}
			onpointerleave={() => onhover?.(null)}
			onfocus={() => onhover?.(u.nama)}
			onblur={() => onhover?.(null)}
		>
			{#if sedang}
				<span class="nama {besar ? 'text-base sm:text-lg' : 'text-[11px] sm:text-xs'}">
					{u.nama}
				</span>
				{#if besar}
					<span class="num mt-0.5 block text-xs opacity-80">
						{fmt((u.penduduk / totalPenduduk) * 100, 1)}%
					</span>
				{/if}
			{/if}
		</button>
	{/each}
</div>

<style>
	.ubin {
		position: absolute;
		padding: 0.5rem 0.55rem;
		text-align: left;
		overflow: hidden;
		background: var(--t-on-sun);
		color: var(--t-sun);
		border: 2px solid var(--t-sun);
		border-radius: 6px;
		transition:
			background 150ms,
			color 150ms;
	}
	.ubin:hover {
		background: color-mix(in oklab, var(--t-on-sun) 78%, var(--t-sun));
	}
	.ubin.aktif {
		background: var(--t-signal);
		color: var(--t-on-signal);
	}
	.nama {
		display: block;
		font-weight: 800;
		letter-spacing: -0.02em;
		line-height: 1.05;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.ubin:focus-visible {
		outline: 3px solid var(--t-on-sun);
		outline-offset: -5px;
	}
</style>
