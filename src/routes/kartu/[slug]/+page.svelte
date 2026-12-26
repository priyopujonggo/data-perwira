<script lang="ts">
	import KartuBingkai from '#lib/components/KartuBingkai.svelte';
	import type { PageProps } from './$types';
	import PetaStatis from '#lib/components/PetaStatis.svelte';
	import {
		kecamatanBySlug,
		kepadatanKabupaten,
		totalPenduduk,
		fmt,
		TAHUN_DATA,
		SUMBER
	} from '#lib/data/kecamatan';

	let { data }: PageProps = $props();
	const k = $derived(kecamatanBySlug(data.slug)!);
	const rasio = $derived(k.kepadatan / kepadatanKabupaten);
	// Ukuran huruf nama menyesuaikan panjang supaya selalu muat satu baris
	const ukuranNama = $derived(Math.min(150, Math.floor(900 / (k.nama.length * 0.56))));
</script>

<svelte:head>
	<title>Kartu Kec. {k.nama} · Data Purbalingga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<KartuBingkai>
	<article
		id="kartu"
		class="relative flex flex-col bg-paper p-[72px] text-ink"
		style="width:1080px;height:1350px"
	>
		<header class="flex items-center justify-between">
			<p class="flex items-center gap-3 text-[34px] font-extrabold tracking-tight">
				<span class="inline-block size-[22px] bg-signal"></span>Data Purbalingga
			</p>
			<p class="kicker border-2 border-ink px-4 py-2 !text-[20px]">Data {TAHUN_DATA}</p>
		</header>

		<p class="kicker mt-14 !text-[22px] text-muted">Kepadatan penduduk per kecamatan</p>
		<h1
			class="mt-3 leading-[0.92] font-extrabold tracking-[-0.045em]"
			style="font-size:{ukuranNama}px"
		>
			<span class="block text-[54px] tracking-[-0.03em] text-muted">Kecamatan</span>{k.nama}
		</h1>

		<div class="mt-8 flex items-end justify-between gap-6">
			<div>
				<p class="num text-[228px] leading-[0.85] font-medium tracking-[-0.07em] text-signal">
					{fmt(k.kepadatan)}
				</p>
				<p class="num mt-4 text-[30px] text-muted">jiwa per km²</p>
			</div>
			<div class="mb-2 text-right">
				<p class="kicker inline-block border-2 border-ink px-5 py-3 !text-[26px]">
					#{k.rank} dari 18
				</p>
				<p class="num mt-4 text-[28px] leading-snug">
					{#if rasio >= 1}{fmt(rasio, 1)}× rata-rata<br />kabupaten ({fmt(
							kepadatanKabupaten
						)}){:else}{fmt(rasio * 100)}% dari rata-rata<br />kabupaten ({fmt(
							kepadatanKabupaten
						)}){/if}
				</p>
			</div>
		</div>

		<div class="mt-6 min-h-0 flex-1">
			<PetaStatis selected={k.nama} label={false} isi />
		</div>

		<footer
			class="kicker mt-6 flex justify-between gap-6 border-t-2 border-line pt-5 !text-[17px] text-muted"
		>
			<p>
				{fmt(k.penduduk)} penduduk · {fmt(k.luas, 1)} km² · n = {fmt(totalPenduduk)}
			</p>
			<p>{SUMBER}</p>
		</footer>
	</article>
</KartuBingkai>
