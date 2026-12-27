<script lang="ts">
	import { kecamatan, fmt, fmtPersen } from '#lib/data/kecamatan';
	import { tahunIndikator, type Indikator } from '#lib/data/indikator';
	import Select from '#lib/components/Select.svelte';
	import { terlihat } from '#lib/actions/terlihat';

	interface Props {
		indikator: Indikator;
		desimal?: number;
	}
	let { indikator, desimal = 0 }: Props = $props();

	const tahun = $derived(tahunIndikator(indikator));
	const nilaiDi = (kode: string, t: number) => indikator.data[String(t)]?.[kode];
	const seri = $derived(
		kecamatan.map((k) => ({
			kode: k.kode,
			nama: k.nama,
			titik: tahun.flatMap((t) => {
				const v = nilaiDi(k.kode, t);
				return v === undefined ? [] : [{ t, v }];
			})
		}))
	);

	// Awal: kecamatan dengan nilai tertinggi di tahun terakhir
	const teratas = $derived(
		[...seri].sort((a, b) => (b.titik.at(-1)?.v ?? -Infinity) - (a.titik.at(-1)?.v ?? -Infinity))[0]
			?.kode ?? ''
	);
	let pilihan = $state<string | null>(null);
	let sorot = $state<string | null>(null);
	let on = $state(false);
	const terpilih = $derived(pilihan ?? teratas);
	const aktif = $derived(sorot ?? terpilih);
	const dataAktif = $derived(seri.find((s) => s.kode === aktif));

	const W = 640;
	const H = 300;
	const M = { k: 52, a: 16, t: 16, b: 32 };
	const semua = $derived(seri.flatMap((s) => s.titik.map((p) => p.v)));
	const rasio = $derived(indikator.meta.kode.startsWith('rasio_'));
	const yMax = $derived(Math.max(...semua) * 1.06 || 1);
	const yMin = $derived(rasio ? Math.min(...semua) * 0.9 : 0);
	const t0 = $derived(tahun[0]);
	const t1 = $derived(tahun[tahun.length - 1]);
	const x = (t: number) => M.k + ((t - t0) / (t1 - t0 || 1)) * (W - M.k - M.a);
	const y = (v: number) => M.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - M.t - M.b);
	const jalur = (p: { t: number; v: number }[]) =>
		p.map((q, i) => `${i ? 'L' : 'M'}${x(q.t).toFixed(1)},${y(q.v).toFixed(1)}`).join('');
	const garisY = $derived([0, 1, 2, 3].map((i) => yMin + ((yMax - yMin) * i) / 3));

	const opsi = kecamatan
		.map((k) => ({ value: k.kode, label: `Kec. ${k.nama}` }))
		.sort((a, b) => a.label.localeCompare(b.label, 'id'));
	const awal = $derived(dataAktif?.titik[0]);
	const akhir = $derived(dataAktif?.titik.at(-1));
</script>

<figure class="w-full" {@attach terlihat(() => (on = true), 0.2)}>
	<div class="flex flex-wrap items-end gap-4">
		<div>
			<span class="block text-sm text-muted">Sorot kecamatan</span>
			<div class="mt-1.5">
				<Select
					value={terpilih}
					onchange={(v: string) => (pilihan = v)}
					{opsi}
					label="Sorot kecamatan pada grafik tren"
					class="w-56 border-2 border-ink bg-paper px-4 py-2 text-base font-semibold text-ink"
				/>
			</div>
		</div>
		<p class="max-w-sm text-sm text-muted">
			Garis tebal adalah kecamatan yang disorot; garis tipis adalah 17 kecamatan lainnya.
		</p>
	</div>

	<svg
		viewBox="0 0 {W} {H}"
		class="mt-5 w-full"
		role="img"
		aria-label="Perubahan {indikator.meta.nama} per kecamatan, {t0} sampai {t1}"
	>
		{#each garisY as g (g)}
			<line x1={M.k} x2={W - M.a} y1={y(g)} y2={y(g)} class="stroke-line" stroke-width="1" />
			<text x={M.k - 8} y={y(g) + 4} text-anchor="end" class="num fill-muted text-[11px]">
				{fmt(g, desimal)}
			</text>
		{/each}
		{#each tahun as t (t)}
			<text x={x(t)} y={H - 10} text-anchor="middle" class="num fill-muted text-[11px]">{t}</text>
		{/each}

		{#each seri as s (s.kode)}
			{#if s.kode !== aktif && s.titik.length > 1}
				<path
					d={jalur(s.titik)}
					fill="none"
					class="stroke-muted"
					stroke-width="1.2"
					opacity={aktif ? 0.28 : 0.4}
				/>
				<path
					d={jalur(s.titik)}
					fill="none"
					stroke="transparent"
					stroke-width="10"
					role="presentation"
					onpointerenter={() => (sorot = s.kode)}
					onpointerleave={() => (sorot = null)}
				/>
			{/if}
		{/each}

		{#if dataAktif && dataAktif.titik.length > 0}
			{#key aktif}
				<path
					d={jalur(dataAktif.titik)}
					fill="none"
					class={['garis stroke-signal', on && 'on']}
					stroke-width="3.5"
					stroke-linecap="round"
					stroke-linejoin="round"
					pathLength="1"
				/>
				{#each dataAktif.titik as p (p.t)}
					<circle cx={x(p.t)} cy={y(p.v)} r="4.5" class={['titik fill-signal', on && 'on']} />
					<text
						x={x(p.t)}
						y={y(p.v) - 11}
						text-anchor="middle"
						class={['num titik fill-ink text-[11px] font-semibold', on && 'on']}
					>
						{fmt(p.v, desimal)}
					</text>
				{/each}
			{/key}
		{/if}
	</svg>

	{#if dataAktif && awal && akhir && awal.v !== akhir.v && awal.v !== 0}
		<p class="mt-3 text-sm">
			Kecamatan {dataAktif.nama}: {fmt(awal.v, desimal)} pada {awal.t}, {fmt(akhir.v, desimal)} pada
			{akhir.t} ({fmtPersen((akhir.v / awal.v - 1) * 100)}).
		</p>
	{/if}
</figure>

<style>
	.garis {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
	}
	.garis.on {
		stroke-dashoffset: 0;
		transition: stroke-dashoffset 1100ms cubic-bezier(0.3, 0.6, 0.2, 1);
	}
	.titik {
		opacity: 0;
	}
	.titik.on {
		opacity: 1;
		transition: opacity 400ms ease-out 700ms;
	}
	@media (prefers-reduced-motion: reduce) {
		.garis,
		.garis.on {
			stroke-dashoffset: 0;
			transition: none;
		}
		.titik,
		.titik.on {
			opacity: 1;
			transition: none;
		}
	}
</style>
