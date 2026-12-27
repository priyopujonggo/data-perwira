<script lang="ts">
	import { fmt } from '#lib/data/kecamatan';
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
	const max = $derived(Math.max(...baris.map((b) => b.nilai), 0) || 1);
</script>

<figure class="w-full" {@attach terlihat(() => (on = true), 0.2)}>
	<ol class="space-y-0.5" aria-label="{nama} per kecamatan, {satuan}">
		{#each baris as b, i (b.kode)}
			<li
				class="group grid grid-cols-[6.5rem_1fr_4rem] items-center gap-3 rounded-tile px-2 py-1 hover:bg-surface sm:grid-cols-[8.5rem_1fr_5rem]"
			>
				<span class="truncate text-sm font-semibold text-muted group-hover:text-ink">{b.nama}</span>
				<span class="block pr-2">
					<span
						class="batang relative block h-0.5 rounded-full bg-cobalt"
						style="width:{on ? (b.nilai / max) * 100 : 0}%; --d:{i * 40}ms"
					>
						<span
							class="absolute top-1/2 right-0 size-3.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-signal ring-4 ring-transparent transition-shadow group-hover:ring-signal/25"
						></span>
					</span>
				</span>
				<span class="num text-right text-sm font-medium">{fmt(b.nilai, desimal)}</span>
			</li>
		{/each}
	</ol>
</figure>

<style>
	.batang {
		transition: width 900ms cubic-bezier(0.2, 0.8, 0.2, 1) var(--d, 0ms);
	}
	@media (prefers-reduced-motion: reduce) {
		.batang {
			transition: none;
		}
	}
</style>
