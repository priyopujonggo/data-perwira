<script lang="ts">
	import type { PageProps } from './$types';
	import BarNilai from '#lib/components/BarNilai.svelte';
	import Select from '#lib/components/Select.svelte';
	import { fmt } from '#lib/data/kecamatan';
	import {
		barisTahun,
		indikatorTopik,
		namaTopik,
		tahunIndikator,
		type Indikator
	} from '#lib/data/indikator';

	let { data }: PageProps = $props();
	const daftar = $derived(indikatorTopik(data.topik));
	const judul = $derived(namaTopik(data.topik));

	// Tahun terpilih per indikator (default: terbaru)
	let tahunPilih = $state<Record<string, string>>({});
	let tabel = $state<Record<string, boolean>>({});
	const tahunAktif = (i: Indikator) => Number(tahunPilih[i.meta.kode] ?? tahunIndikator(i).at(-1));
	const opsiTahun = (i: Indikator): { value: string; label: string }[] =>
		tahunIndikator(i)
			.reverse()
			.map((t) => ({ value: String(t), label: String(t) }));
	const desimal = (i: Indikator) =>
		Object.values(i.data).some((t) => Object.values(t).some((v) => !Number.isInteger(v))) ? 2 : 0;
</script>

<svelte:head>
	<title>{judul} · Data Purbalingga</title>
	<meta name="description" content="{judul} per kecamatan di Kabupaten Purbalingga." />
</svelte:head>

<main class="mx-auto max-w-[1200px] px-6 pt-28 pb-20">
	<p class="kicker text-muted">Topik</p>
	<h1 class="mt-2 text-4xl font-bold tracking-tight md:text-5xl">{judul}</h1>

	{#each daftar as i (i.meta.kode)}
		{const th = $derived(tahunAktif(i))}
		{const baris = $derived(barisTahun(i, th))}
		{const tahun = $derived(tahunIndikator(i))}
		{const tinggi = $derived(baris[0])}
		{const rendah = $derived(baris[baris.length - 1])}
		<section class="mt-14 grid gap-10 lg:grid-cols-[1fr_20rem]" aria-labelledby="h-{i.meta.kode}">
			<div>
				<h2 id="h-{i.meta.kode}" class="text-2xl font-bold tracking-tight">{i.meta.nama}</h2>
				<p class="kicker mt-1 text-muted">{i.meta.satuan} per kecamatan · {th}</p>
				{#if i.meta.deskripsi}<p class="mt-3 max-w-2xl text-muted">{i.meta.deskripsi}</p>{/if}
				<div class="mt-6">
					<BarNilai
						{baris}
						satuan={i.meta.satuan}
						nama={i.meta.nama}
						tabel={tabel[i.meta.kode]}
						desimal={desimal(i)}
					/>
				</div>
				<p class="kicker mt-6 text-muted">{i.sumber[String(th)]}</p>
			</div>

			<aside class="h-fit space-y-4 border border-line bg-surface p-5">
				{#if tahun.length > 1}
					<div>
						<p class="kicker text-muted">Tahun</p>
						<div class="mt-2">
							<Select
								value={String(th)}
								onchange={(v: string) => (tahunPilih[i.meta.kode] = v)}
								opsi={opsiTahun(i)}
								label="Tahun {i.meta.nama}"
								class="w-full border-2 border-ink bg-paper px-4 py-2 text-lg font-semibold text-ink"
							/>
						</div>
					</div>
				{/if}
				{#if tinggi}
					<dl class="space-y-3 text-sm">
						<div>
							<dt class="kicker text-muted">Tertinggi</dt>
							<dd class="num text-xl font-semibold">
								{fmt(tinggi.nilai, desimal(i))}
								<span class="font-sans text-sm font-normal text-muted">· {tinggi.nama}</span>
							</dd>
						</div>
						<div>
							<dt class="kicker text-muted">Terendah</dt>
							<dd class="num text-xl font-semibold">
								{fmt(rendah.nilai, desimal(i))}
								<span class="font-sans text-sm font-normal text-muted">· {rendah.nama}</span>
							</dd>
						</div>
					</dl>
				{/if}
				<button
					type="button"
					class="kicker border border-line px-3 py-2 hover:border-ink"
					onclick={() => (tabel[i.meta.kode] = !tabel[i.meta.kode])}
				>
					{tabel[i.meta.kode] ? 'Tampilkan bagan' : 'Tampilkan tabel'}
				</button>
			</aside>
		</section>
	{/each}
</main>
