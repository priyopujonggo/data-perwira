<script lang="ts">
	import { fmt } from '#lib/data/kecamatan';
	import { median } from '#lib/data/tampilan';
	import { terlihat } from '#lib/actions/terlihat';
	import type { BarisNilai } from '#lib/data/indikator';

	interface Props {
		baris: BarisNilai[];
		satuan: string;
		nama: string;
		desimal?: number;
	}
	let { baris, satuan, nama, desimal = 0 }: Props = $props();

	let on = $state(false);
	const nilai = $derived(baris.map((b) => b.nilai));
	const med = $derived(median(nilai));
	const lo = $derived(Math.min(...nilai));
	const hi = $derived(Math.max(...nilai));
	const pad = $derived((hi - lo) * 0.08 || 1);
	const pos = (v: number) => ((v - lo + pad) / (hi - lo + 2 * pad)) * 100;
</script>

<figure class="w-full" {@attach terlihat(() => (on = true), 0.2)}>
	<p class="text-sm text-muted">
		Tiap titik satu kecamatan. Garis tegak menandai median kecamatan ({fmt(med, desimal)}); titik
		oranye di atasnya, biru di bawahnya.
	</p>
	<ol class="mt-4" aria-label="{nama} per kecamatan, {satuan}">
		{#each baris as b, i (b.kode)}
			{const atas = $derived(b.nilai >= med)}
			<li
				class="group grid grid-cols-[6.5rem_1fr_4rem] items-center gap-3 rounded-tile px-2 hover:bg-surface sm:grid-cols-[8.5rem_1fr_5rem]"
			>
				<span class="truncate text-sm font-semibold text-muted group-hover:text-ink">{b.nama}</span>
				<span class="relative block h-8">
					<span class="absolute inset-x-0 top-1/2 h-px bg-line"></span>
					<span
						class="absolute top-0 h-full w-px bg-muted/50"
						style="left:{pos(med)}%"
						aria-hidden="true"
					></span>
					<span
						class="dot absolute top-1/2 size-3.5 rounded-full group-hover:scale-150 {atas
							? 'bg-signal'
							: 'bg-cobalt'}"
						style="left:{on ? pos(b.nilai) : pos(med)}%; --d:{i * 40}ms; opacity:{on ? 1 : 0}"
					></span>
				</span>
				<span class="num text-right text-sm font-medium">{fmt(b.nilai, desimal)}</span>
			</li>
		{/each}
	</ol>
</figure>

<style>
	.dot {
		translate: -50% -50%;
		transition:
			left 900ms cubic-bezier(0.3, 1.35, 0.4, 1) var(--d, 0ms),
			opacity 300ms ease-out var(--d, 0ms),
			scale 150ms ease-out;
	}
	@media (prefers-reduced-motion: reduce) {
		.dot {
			transition: none;
		}
	}
</style>
