<script lang="ts">
	import { kecamatan, fmt, totalPenduduk, TAHUN_DATA, SUMBER } from '#lib/data/kecamatan';

	interface Props {
		selected: string;
		hovered?: string | null;
		tabel?: boolean;
		onselect: (nama: string) => void;
		onhover?: (nama: string | null) => void;
	}
	let { selected, hovered = null, tabel = false, onselect, onhover }: Props = $props();

	const max = kecamatan[0].kepadatan;
	let terlihat = $state(false);

	// Bar tumbuh saat bagan masuk layar
	function saatTerlihat(node: HTMLElement) {
		if (typeof IntersectionObserver === 'undefined') {
			terlihat = true;
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					terlihat = true;
					io.disconnect();
				}
			},
			{ threshold: 0.2 }
		);
		io.observe(node);
		return () => io.disconnect();
	}
</script>

<figure {@attach saatTerlihat} class="w-full">
	{#if !tabel}
		<ol
			class="space-y-0.5"
			aria-label="Kepadatan penduduk per kecamatan, jiwa per kilometer persegi"
		>
			{#each kecamatan as k, i (k.kode)}
				{const aktif = $derived(k.nama === (hovered ?? selected))}
				<li>
					<button
						type="button"
						class={[
							'row grid w-full grid-cols-[6.5rem_1fr_3.5rem] items-end gap-3 px-2 text-left sm:grid-cols-[8.5rem_1fr_4.5rem]',
							aktif && 'aktif'
						]}
						onclick={() => onselect(k.nama)}
						onpointerenter={() => onhover?.(k.nama)}
						onpointerleave={() => onhover?.(null)}
						onfocus={() => onhover?.(k.nama)}
						onblur={() => onhover?.(null)}
					>
						<span class="truncate pb-0.5 text-sm font-semibold {aktif ? 'text-ink' : 'text-muted'}">
							{k.nama}
						</span>
						<span class="track">
							<span
								class={['bar', terlihat && 'on']}
								style="width:{terlihat ? (k.kepadatan / max) * 100 : 0}%; --d:{i * 45}ms"
							></span>
						</span>
						<span class="num pb-0.5 text-right text-sm font-medium">{fmt(k.kepadatan)}</span>
					</button>
				</li>
			{/each}
		</ol>
	{:else}
		<div class="overflow-x-auto">
			<table class="num w-full min-w-[32rem] text-sm">
				<caption class="sr-only">Kepadatan penduduk per kecamatan</caption>
				<thead class="kicker text-muted">
					<tr class="border-b border-line">
						<th class="py-2 text-left font-normal">#</th>
						<th class="py-2 text-left font-normal">Kecamatan</th>
						<th class="py-2 text-right font-normal">Penduduk</th>
						<th class="py-2 text-right font-normal">Luas km²</th>
						<th class="py-2 text-right font-normal">Jiwa/km²</th>
					</tr>
				</thead>
				<tbody>
					{#each kecamatan as k (k.kode)}
						<tr class="border-b border-line/60">
							<td class="py-2 text-muted">{k.rank}</td>
							<td class="py-2 font-sans font-semibold">{k.nama}</td>
							<td class="py-2 text-right">{fmt(k.penduduk)}</td>
							<td class="py-2 text-right">{fmt(k.luas, 2)}</td>
							<td class="py-2 text-right">{fmt(k.kepadatan)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}

	<p class="kicker mt-6 text-muted">
		n = {fmt(totalPenduduk)} penduduk · data {TAHUN_DATA} · {SUMBER}
	</p>
</figure>

<style>
	.row {
		--top: var(--t-signal);
		--front: var(--t-cobalt);
		--side: var(--t-side);
		cursor: pointer;
	}
	/* Kecamatan aktif: balok terangkat, muka depan oranye, sisi atas kuning */
	.row.aktif {
		--top: var(--t-sun);
		--front: var(--t-signal);
		--side: color-mix(in oklab, var(--t-signal) 55%, black);
	}
	.track {
		display: block;
		padding: 13px 14px 2px 0; /* ruang untuk sisi atas dan sisi samping balok */
	}
	/* Balok isometrik dari CSS: muka depan + dua jajar genjang (atas, ujung) */
	.bar {
		position: relative;
		display: block;
		height: 18px;
		background: var(--front);
		transition:
			width 900ms cubic-bezier(0.2, 0.8, 0.2, 1) var(--d, 0ms),
			translate 160ms ease-out 0ms;
	}
	.bar::before {
		content: '';
		position: absolute;
		left: 0;
		bottom: 100%;
		width: 100%;
		height: 10px;
		background: var(--top);
		transform-origin: 0 100%;
		transform: skewX(-45deg);
	}
	.bar::after {
		content: '';
		position: absolute;
		left: 100%;
		top: 0;
		width: 10px;
		height: 100%;
		background: var(--side);
		transform-origin: 0 0;
		transform: skewY(-45deg);
		opacity: 0;
	}
	.bar.on::after {
		opacity: 1;
	}
	.aktif .bar {
		translate: -3px -3px;
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
