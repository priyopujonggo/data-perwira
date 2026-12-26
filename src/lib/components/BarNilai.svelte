<script lang="ts">
	import { fmt } from '#lib/data/kecamatan';
	import type { BarisNilai } from '#lib/data/indikator';

	interface Props {
		baris: BarisNilai[];
		satuan: string;
		nama: string;
		tabel?: boolean;
		desimal?: number;
	}
	let { baris, satuan, nama, tabel = false, desimal = 0 }: Props = $props();

	let terpilih = $state<string | null>(null);
	let terlihat = $state(false);
	const max = $derived(Math.max(...baris.map((b) => b.nilai), 0) || 1);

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
		<ol class="space-y-0.5" aria-label="{nama} per kecamatan, {satuan}">
			{#each baris as b, i (b.kode)}
				{const aktif = $derived(terpilih === b.kode)}
				<li>
					<button
						type="button"
						class={[
							'row grid w-full grid-cols-[6.5rem_1fr_4rem] items-end gap-3 px-2 text-left sm:grid-cols-[8.5rem_1fr_5rem]',
							aktif && 'aktif'
						]}
						onpointerenter={() => (terpilih = b.kode)}
						onpointerleave={() => (terpilih = null)}
						onfocus={() => (terpilih = b.kode)}
						onblur={() => (terpilih = null)}
					>
						<span class="truncate pb-0.5 text-sm font-semibold {aktif ? 'text-ink' : 'text-muted'}">
							{b.nama}
						</span>
						<span class="track">
							<span
								class={['bar', terlihat && 'on']}
								style="width:{terlihat ? (b.nilai / max) * 100 : 0}%; --d:{i * 45}ms"
							></span>
						</span>
						<span class="num pb-0.5 text-right text-sm font-medium">{fmt(b.nilai, desimal)}</span>
					</button>
				</li>
			{/each}
		</ol>
	{:else}
		<div class="overflow-x-auto">
			<table class="num w-full min-w-[24rem] text-sm">
				<caption class="sr-only">{nama} per kecamatan</caption>
				<thead class="kicker text-muted">
					<tr class="border-b border-line">
						<th class="py-2 text-left font-normal">#</th>
						<th class="py-2 text-left font-normal">Kecamatan</th>
						<th class="py-2 text-right font-normal">{satuan}</th>
					</tr>
				</thead>
				<tbody>
					{#each baris as b, i (b.kode)}
						<tr class="border-b border-line/60">
							<td class="py-2 text-muted">{i + 1}</td>
							<td class="py-2 font-sans font-semibold">{b.nama}</td>
							<td class="py-2 text-right">{fmt(b.nilai, desimal)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</figure>

<style>
	.row {
		--top: var(--t-signal);
		--front: var(--t-cobalt);
		--side: var(--t-side);
		cursor: default;
	}
	.row.aktif {
		--top: var(--t-sun);
		--front: var(--t-signal);
		--side: color-mix(in oklab, var(--t-signal) 55%, black);
	}
	.track {
		display: block;
		padding: 13px 14px 2px 0;
	}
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
