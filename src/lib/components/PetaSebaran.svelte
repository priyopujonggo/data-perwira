<script lang="ts">
	import { kecamatan, viewBox, fmt } from '#lib/data/kecamatan';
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
	let aktif = $state<string | null>(null);

	const nilai = $derived(new Map(baris.map((b) => [b.kode, b.nilai])));
	const lo = $derived(Math.min(...baris.map((b) => b.nilai)));
	const hi = $derived(Math.max(...baris.map((b) => b.nilai)));
	const isi = (v: number | undefined) => {
		if (v === undefined) return 'var(--t-line)';
		const p = hi === lo ? 60 : 18 + 72 * ((v - lo) / (hi - lo));
		return `color-mix(in oklab, var(--t-cobalt) ${p}%, var(--t-surface))`;
	};
	// Gelombang muncul dari barat ke timur, mengikuti titik tengah tiap kecamatan
	const xs = kecamatan.map((k) => k.cx);
	const xMin = Math.min(...xs);
	const xLebar = Math.max(...xs) - xMin || 1;
	const jeda = (cx: number) => Math.round(((cx - xMin) / xLebar) * 700);

	const sorot = $derived(aktif ? kecamatan.find((k) => k.kode === aktif) : undefined);
</script>

<figure class="w-full" {@attach terlihat(() => (on = true), 0.2)}>
	<div class="grid items-center gap-6 sm:grid-cols-[minmax(0,26rem)_1fr]">
		<svg
			viewBox={viewBox.join(' ')}
			class="w-full"
			role="img"
			aria-label="Peta {nama} per kecamatan, {satuan}"
		>
			{#each kecamatan as k (k.kode)}
				<path
					d={k.d}
					class={['kec', aktif === k.kode && 'sorot']}
					style="fill:{isi(nilai.get(k.kode))}; opacity:{on ? 1 : 0}; --d:{jeda(k.cx)}ms"
					role="button"
					tabindex="0"
					aria-label="{k.nama}: {nilai.has(k.kode)
						? fmt(nilai.get(k.kode)!, desimal)
						: 'tidak ada data'}"
					onclick={() => (aktif = aktif === k.kode ? null : k.kode)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							aktif = aktif === k.kode ? null : k.kode;
						}
					}}
					onpointerenter={() => (aktif = k.kode)}
					onpointerleave={() => (aktif = null)}
					onfocus={() => (aktif = k.kode)}
					onblur={() => (aktif = null)}
				/>
			{/each}
		</svg>

		<div>
			<p class="text-sm text-muted">Kecamatan</p>
			<p class="mt-1 text-2xl font-extrabold tracking-[-0.03em]" aria-live="polite">
				{sorot ? `Kecamatan ${sorot.nama}` : 'Arahkan ke peta'}
			</p>
			<p class="num mt-1 text-3xl font-medium tracking-[-0.04em] text-signal">
				{#if sorot && nilai.has(sorot.kode)}
					{fmt(nilai.get(sorot.kode)!, desimal)}
				{:else}
					&nbsp;
				{/if}
			</p>
			<p class="text-sm text-muted">{satuan}</p>

			<div
				class="mt-6 h-2.5 max-w-64 rounded-full"
				style="background:linear-gradient(to right, {isi(lo)}, {isi(hi)})"
				aria-hidden="true"
			></div>
			<p class="num mt-1.5 flex max-w-64 justify-between text-xs text-muted">
				<span>{fmt(lo, desimal)}</span>
				<span>{fmt(hi, desimal)}</span>
			</p>
		</div>
	</div>
</figure>

<style>
	.kec {
		stroke: var(--t-paper);
		stroke-width: 1.5;
		vector-effect: non-scaling-stroke;
		transition:
			opacity 600ms ease-out var(--d, 0ms),
			stroke 150ms;
		outline: none;
	}
	.kec.sorot {
		stroke: var(--t-signal);
		stroke-width: 3;
	}
	@media (prefers-reduced-motion: reduce) {
		.kec {
			transition: none;
		}
	}
</style>
