<script lang="ts">
	import { fmt, fmtPersen } from '#lib/data/kecamatan';
	import { barisTahun, tahunIndikator, type Indikator } from '#lib/data/indikator';
	import { terlihat } from '#lib/actions/terlihat';

	interface Props {
		indikator: Indikator;
		tahun: number;
		desimal?: number;
	}
	let { indikator, tahun, desimal = 0 }: Props = $props();

	let on = $state(false);
	const baris = $derived(barisTahun(indikator, tahun));
	const max = $derived(Math.max(...baris.map((b) => b.nilai), 0) || 1);
	const tahunSampai = $derived(tahunIndikator(indikator).filter((t) => t <= tahun));
	const t0 = $derived(tahunSampai[0]);
	const adaTren = $derived(tahunSampai.length >= 2);

	// Deret nilai tiap kecamatan sampai tahun terpilih, untuk garis mini dan perubahan
	const deret = (kode: string) =>
		tahunSampai.flatMap((t) => {
			const v = indikator.data[String(t)]?.[kode];
			return v === undefined ? [] : [{ t, v }];
		});

	const SW = 72;
	const SH = 22;
	function garis(d: { t: number; v: number }[]) {
		if (d.length < 2) return '';
		const vs = d.map((p) => p.v);
		const lo = Math.min(...vs);
		const hi = Math.max(...vs);
		const x = (t: number) => 3 + ((t - t0) / (tahun - t0 || 1)) * (SW - 6);
		const y = (v: number) => (hi === lo ? SH / 2 : SH - 3 - ((v - lo) / (hi - lo)) * (SH - 6));
		return d.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
	}
	function ujung(d: { t: number; v: number }[]) {
		const vs = d.map((p) => p.v);
		const lo = Math.min(...vs);
		const hi = Math.max(...vs);
		const a = d[d.length - 1];
		return {
			cx: SW - 3,
			cy: hi === lo ? SH / 2 : SH - 3 - ((a.v - lo) / (hi - lo)) * (SH - 6)
		};
	}
	const ubah = (d: { t: number; v: number }[]) =>
		d.length >= 2 && d[0].v !== 0 ? (d[d.length - 1].v / d[0].v - 1) * 100 : undefined;

	const kolom = $derived(
		adaTren
			? 'grid-cols-[6.5rem_1fr_4rem] sm:grid-cols-[1.5rem_8rem_1fr_4.5rem_4.5rem_4.5rem]'
			: 'grid-cols-[6.5rem_1fr_4rem] sm:grid-cols-[1.5rem_8rem_1fr_4.5rem]'
	);
</script>

<figure class="w-full" {@attach terlihat(() => (on = true), 0.2)}>
	<div
		class="hidden items-end gap-3 px-2 pb-2 text-xs text-muted sm:grid {kolom}"
		aria-hidden="true"
	>
		<span>#</span>
		<span>Kecamatan</span>
		<span></span>
		<span class="text-right">{indikator.meta.satuan}</span>
		{#if adaTren}
			<span>Tren</span>
			<span class="text-right">{t0} ke {tahun}</span>
		{/if}
	</div>
	<ol class="border-t border-line" aria-label="{indikator.meta.nama} per kecamatan, peringkat">
		{#each baris as b, i (b.kode)}
			{const d = $derived(deret(b.kode))}
			{const p = $derived(ubah(d))}
			<li
				class="group grid items-center gap-3 rounded-tile border-b border-line/60 px-2 py-2 hover:bg-surface {kolom}"
			>
				<span class="num hidden text-xs text-muted sm:block">{i + 1}</span>
				<span class="truncate text-sm font-semibold">{b.nama}</span>
				<span class="block h-2 overflow-hidden rounded-full bg-line/70">
					<span
						class="isi block h-full rounded-full bg-cobalt group-hover:bg-signal"
						style="width:{on ? (b.nilai / max) * 100 : 0}%; --d:{i * 35}ms"
					></span>
				</span>
				<span class="num text-right text-sm font-medium">{fmt(b.nilai, desimal)}</span>
				{#if adaTren}
					<svg viewBox="0 0 {SW} {SH}" class="hidden h-[22px] w-[72px] sm:block" aria-hidden="true">
						{#if d.length >= 2}
							<path
								d={garis(d)}
								fill="none"
								class={['spark stroke-muted group-hover:stroke-signal', on && 'on']}
								stroke-width="1.6"
								stroke-linecap="round"
								stroke-linejoin="round"
								pathLength="1"
							/>
							<circle {...ujung(d)} r="2.4" class="fill-signal" />
						{/if}
					</svg>
					<span
						class="num hidden text-right text-xs sm:block {p === undefined
							? 'text-muted'
							: p < 0
								? 'text-cobalt'
								: 'text-signal'}"
					>
						{p === undefined ? '-' : fmtPersen(p, 1)}
					</span>
				{/if}
			</li>
		{/each}
	</ol>
</figure>

<style>
	.isi {
		transition: width 900ms cubic-bezier(0.2, 0.8, 0.2, 1) var(--d, 0ms);
	}
	.spark {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
	}
	.spark.on {
		stroke-dashoffset: 0;
		transition: stroke-dashoffset 900ms ease-out 300ms;
	}
	@media (prefers-reduced-motion: reduce) {
		.isi {
			transition: none;
		}
		.spark,
		.spark.on {
			stroke-dashoffset: 0;
			transition: none;
		}
	}
</style>
