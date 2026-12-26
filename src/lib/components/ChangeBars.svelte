<script lang="ts">
	import { fmt, fmtPersen, type Perubahan } from '#lib/data/kecamatan';

	interface Props {
		baris: Perubahan[];
		metrik: 'persen' | 'jiwa';
		selected: string;
		hovered?: string | null;
		tabel?: boolean;
		dari: number;
		ke: number;
		onselect: (nama: string) => void;
		onhover?: (nama: string | null) => void;
	}
	let {
		baris,
		metrik,
		selected,
		hovered = null,
		tabel = false,
		dari,
		ke,
		onselect,
		onhover
	}: Props = $props();

	const nilai = (r: Perubahan) => (metrik === 'persen' ? r.persen : r.selisih);
	const urut = $derived([...baris].sort((a, b) => nilai(b) - nilai(a)));
	const lo = $derived(Math.min(0, ...baris.map(nilai)));
	const hi = $derived(Math.max(0, ...baris.map(nilai)));
	const span = $derived(hi - lo || 1);
	const nol = $derived((-lo / span) * 100);
	const geom = (v: number) =>
		v >= 0
			? { left: nol, lebar: (v / span) * 100 }
			: { left: nol + (v / span) * 100, lebar: (-v / span) * 100 };
	const teks = (r: Perubahan) =>
		metrik === 'persen' ? fmtPersen(r.persen) : `${r.selisih > 0 ? '+' : ''}${fmt(r.selisih)}`;

	let terlihat = $state(false);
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
			aria-label={metrik === 'persen'
				? `Perubahan penduduk ${dari} ke ${ke} per kecamatan, dalam persen`
				: `Perubahan penduduk ${dari} ke ${ke} per kecamatan, dalam jiwa`}
		>
			{#each urut as r, i (r.kode)}
				{const aktif = $derived(r.nama === (hovered ?? selected))}
				{const g = $derived(geom(nilai(r)))}
				<li>
					<button
						type="button"
						class={[
							'row grid w-full grid-cols-[6.5rem_1fr_4.5rem] items-end gap-3 px-2 text-left sm:grid-cols-[8.5rem_1fr_5.5rem]',
							nilai(r) < 0 && 'turun',
							aktif && 'aktif'
						]}
						onclick={() => onselect(r.nama)}
						onpointerenter={() => onhover?.(r.nama)}
						onpointerleave={() => onhover?.(null)}
						onfocus={() => onhover?.(r.nama)}
						onblur={() => onhover?.(null)}
					>
						<span class="truncate pb-0.5 text-sm font-semibold {aktif ? 'text-ink' : 'text-muted'}">
							{r.nama}
						</span>
						<span class="track">
							<span class="nol" style="left:{nol}%"></span>
							<span
								class="bar"
								style="left:{g.left}%; width:{terlihat ? g.lebar : 0}%; --d:{i * 40}ms"
							></span>
						</span>
						<span class="num pb-0.5 text-right text-sm font-medium">{teks(r)}</span>
					</button>
				</li>
			{/each}
		</ol>
	{:else}
		<div class="overflow-x-auto">
			<table class="num w-full min-w-[34rem] text-sm">
				<caption class="sr-only">Perubahan penduduk per kecamatan, {dari} ke {ke}</caption>
				<thead>
					<tr class="border-b-2 border-ink text-left">
						<th scope="col" class="py-2 pr-3">Kecamatan</th>
						<th scope="col" class="py-2 text-right">{dari}</th>
						<th scope="col" class="py-2 text-right">{ke}</th>
						<th scope="col" class="py-2 text-right">Selisih</th>
						<th scope="col" class="py-2 text-right">Total</th>
						<th scope="col" class="py-2 text-right">Per tahun</th>
					</tr>
				</thead>
				<tbody>
					{#each urut as r (r.kode)}
						<tr class="border-b border-line">
							<th scope="row" class="py-1.5 pr-3 text-left font-semibold">{r.nama}</th>
							<td class="text-right">{fmt(r.dari)}</td>
							<td class="text-right">{fmt(r.ke)}</td>
							<td class="text-right">{r.selisih > 0 ? '+' : ''}{fmt(r.selisih)}</td>
							<td class="text-right">{fmtPersen(r.persen)}</td>
							<td class="text-right">{fmtPersen(r.pertahun, 2)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</figure>

<style>
	.row {
		cursor: pointer;
		/* naik: muka oranye + sisi atas kuning; turun: ungu */
		--front: var(--t-signal);
		--top: var(--t-sun);
		--side: color-mix(in oklab, var(--t-signal) 55%, black);
	}
	.row.turun {
		--front: var(--t-iris);
		--top: color-mix(in oklab, var(--t-iris) 55%, var(--t-paper));
		--side: color-mix(in oklab, var(--t-iris) 55%, black);
	}
	.row:hover,
	.row.aktif {
		background: color-mix(in oklab, var(--t-ink) 6%, transparent);
	}
	.track {
		position: relative;
		display: block;
		height: 33px;
		margin-right: 14px; /* ruang untuk sisi ujung balok */
	}
	.nol {
		position: absolute;
		top: 4px;
		bottom: 0;
		width: 1px;
		background: var(--t-muted);
		opacity: 0.6;
	}
	/* Balok isometrik dari CSS: muka depan + dua jajar genjang (atas, ujung), sama dengan bar kepadatan */
	.bar {
		position: absolute;
		top: 13px;
		height: 18px;
		background: var(--front);
		transition:
			width 800ms cubic-bezier(0.2, 0.8, 0.2, 1) var(--d, 0ms),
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
