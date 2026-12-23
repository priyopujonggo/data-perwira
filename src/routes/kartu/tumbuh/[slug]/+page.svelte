<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import Tren from '#lib/components/Tren.svelte';
	import {
		kecamatanBySlug,
		deret,
		fmt,
		fmtPersen,
		jenisData,
		perubahan,
		perubahanKabupaten,
		tahunList,
		totalTahun
	} from '#lib/data/kecamatan';

	let { data }: PageProps = $props();
	const k = $derived(kecamatanBySlug(data.slug)!);
	const dari = tahunList[0];
	const ke = tahunList[tahunList.length - 1];
	const p = $derived(perubahan(dari, ke).find((r) => r.kode === k.kode)!);
	const kab = perubahanKabupaten(dari, ke);
	const naik = $derived(p.persen >= 0);
	const proyeksi = jenisData(ke) === 'proyeksi' || jenisData(dari) === 'proyeksi';
	const ukuranNama = $derived(Math.min(150, Math.floor(900 / (k.nama.length * 0.56))));

	let skala = $state(1);
	onMount(() => {
		const hitung = () => (skala = Math.min(1, window.innerWidth / 1080));
		hitung();
		window.addEventListener('resize', hitung);
		return () => window.removeEventListener('resize', hitung);
	});
</script>

<svelte:head>
	<title>Kartu pertumbuhan Kec. {k.nama} · Data Purbalingga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="grid min-h-dvh place-items-start justify-center bg-surface" style="overflow:hidden">
	<div style="width:{1080 * skala}px;height:{1350 * skala}px">
		<article
			id="kartu"
			class="relative flex flex-col bg-paper p-[72px] text-ink"
			style="width:1080px;height:1350px;transform:scale({skala});transform-origin:top left"
		>
			<header class="flex items-center justify-between">
				<p class="flex items-center gap-3 text-[34px] font-extrabold tracking-tight">
					<span class="inline-block size-[22px] bg-signal"></span>Data Purbalingga
				</p>
				<p class="kicker border-2 border-ink px-4 py-2 !text-[20px]">{dari} → {ke}</p>
			</header>

			<p class="kicker mt-14 !text-[22px] text-muted">Perubahan jumlah penduduk</p>
			<h1
				class="mt-3 leading-[0.92] font-extrabold tracking-[-0.045em]"
				style="font-size:{ukuranNama}px"
			>
				<span class="block text-[54px] tracking-[-0.03em] text-muted">Kecamatan</span>{k.nama}
			</h1>

			<div class="mt-8 flex items-end justify-between gap-6">
				<div>
					<p
						class="num text-[180px] leading-[0.85] font-medium tracking-[-0.07em] {naik
							? 'text-signal'
							: 'text-iris'}"
					>
						{fmtPersen(p.persen)}
					</p>
					<p class="num mt-9 text-[30px] leading-snug text-muted">
						{p.selisih > 0 ? '+' : ''}{fmt(p.selisih)} jiwa<br />{fmtPersen(p.pertahun, 2)} per tahun
					</p>
				</div>
				<div class="mb-2 text-right">
					<p class="kicker inline-block border-2 border-ink px-5 py-3 !text-[26px]">
						#{p.rank} dari 18
					</p>
					<p class="kicker mt-3 !text-[17px] text-muted">urutan laju tumbuh</p>
					<p class="num mt-5 text-[26px] leading-snug">
						kabupaten<br />{fmtPersen(kab.persen)} ({fmtPersen(kab.pertahun, 2)}/th)
					</p>
				</div>
			</div>

			<div class="mt-auto pt-6">
				<Tren titik={deret(k.kode)} nama="Kec. {k.nama}" legenda={18} />
			</div>

			<footer
				class="kicker mt-6 flex justify-between gap-6 border-t-2 border-line pt-5 !text-[17px] text-muted"
			>
				<p>
					{fmt(p.dari)} → {fmt(p.ke)} jiwa · n = {fmt(totalTahun(ke))}
				</p>
				<p>BPS{proyeksi ? ` · angka ${ke} proyeksi` : ''}</p>
			</footer>
		</article>
	</div>
</div>
