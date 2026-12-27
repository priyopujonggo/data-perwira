<script lang="ts">
	import type { PageProps } from './$types';
	import BarNilai from '#lib/components/BarNilai.svelte';
	import DotPlot from '#lib/components/DotPlot.svelte';
	import Lolipop from '#lib/components/Lolipop.svelte';
	import PetaSebaran from '#lib/components/PetaSebaran.svelte';
	import TrenIndikator from '#lib/components/TrenIndikator.svelte';
	import Select from '#lib/components/Select.svelte';
	import { fmt } from '#lib/data/kecamatan';
	import { jenisBagan, median } from '#lib/data/tampilan';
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

	// Topik dengan banyak indikator (Pendidikan) dibagi per jenjang supaya tidak satu halaman panjang
	const jenjang = [
		{ id: 'tk_ra', nama: 'TK/RA' },
		{ id: 'sd_mi', nama: 'SD/MI' },
		{ id: 'smp_mts', nama: 'SMP/MTs' },
		{ id: 'sma_smk_ma', nama: 'SMA/SMK/MA' }
	];
	const grup = $derived(
		daftar.length > 8
			? jenjang.filter((g) => daftar.some((i) => i.meta.kode.endsWith(`_${g.id}`)))
			: []
	);
	const adaTab = $derived(grup.length >= 2);
	let tabPilih = $state<string | null>(null);
	const tab = $derived(tabPilih ?? grup[0]?.id ?? 'semua');
	const tampilDaftar = $derived(
		!adaTab || tab === 'semua' ? daftar : daftar.filter((i) => i.meta.kode.endsWith(`_${tab}`))
	);

	type Mode = 'bagan' | 'tren' | 'tabel';
	let tahunPilih = $state<Record<string, string>>({});
	let mode = $state<Record<string, Mode>>({});
	const tahunAktif = (i: Indikator) => Number(tahunPilih[i.meta.kode] ?? tahunIndikator(i).at(-1));
	const opsiTahun = (i: Indikator): { value: string; label: string }[] =>
		tahunIndikator(i)
			.reverse()
			.map((t) => ({ value: String(t), label: String(t) }));
	const desimal = (i: Indikator) =>
		Object.values(i.data).some((t) => Object.values(t).some((v) => !Number.isInteger(v))) ? 2 : 0;
	const modeDari = (i: Indikator): Mode => mode[i.meta.kode] ?? 'bagan';
	const pilihanMode = (i: Indikator) => [
		{ v: 'bagan' as const, l: 'Bagan' },
		...(tahunIndikator(i).length >= 3 ? [{ v: 'tren' as const, l: 'Tren' }] : []),
		{ v: 'tabel' as const, l: 'Tabel' }
	];
</script>

<svelte:head>
	<title>{judul} · Data Purbalingga</title>
	<meta name="description" content="{judul} per kecamatan di Kabupaten Purbalingga." />
</svelte:head>

<main class="mx-auto max-w-[1200px] px-6 pt-28 pb-20">
	<p class="text-sm text-muted">Topik</p>
	<h1 class="mt-1 text-4xl font-bold tracking-tight md:text-5xl">{judul}</h1>

	{#if adaTab}
		<div role="tablist" aria-label="Jenjang pendidikan" class="mt-8 flex flex-wrap gap-2">
			{#each [...grup, { id: 'semua', nama: 'Semua' }] as g (g.id)}
				<button
					type="button"
					role="tab"
					aria-selected={tab === g.id}
					aria-controls="panel-indikator"
					class="rounded-full border px-4 py-2 text-sm font-semibold {tab === g.id
						? 'border-ink bg-ink text-paper'
						: 'border-line hover:border-ink'}"
					onclick={() => (tabPilih = g.id)}
				>
					{g.nama}
				</button>
			{/each}
		</div>
	{/if}

	<div id="panel-indikator" role={adaTab ? 'tabpanel' : undefined}>
		{#each tampilDaftar as i (i.meta.kode)}
			{const th = $derived(tahunAktif(i))}
			{const baris = $derived(barisTahun(i, th))}
			{const tahun = $derived(tahunIndikator(i))}
			{const tinggi = $derived(baris[0])}
			{const rendah = $derived(baris[baris.length - 1])}
			{const m = $derived(modeDari(i))}
			{const jenis = $derived(jenisBagan(i.meta.kode))}
			{const des = $derived(desimal(i))}
			<section class="mt-14 grid gap-10 lg:grid-cols-[1fr_20rem]" aria-labelledby="h-{i.meta.kode}">
				<div>
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div>
							<h2 id="h-{i.meta.kode}" class="text-2xl font-bold tracking-tight">{i.meta.nama}</h2>
							<p class="mt-1 text-sm text-muted">
								{i.meta.satuan} per kecamatan{m === 'tren'
									? `, ${tahun[0]} sampai ${tahun.at(-1)}`
									: `, ${th}`}
							</p>
						</div>
						<div
							role="group"
							aria-label="Tampilan {i.meta.nama}"
							class="flex overflow-hidden rounded-card border border-line"
						>
							{#each pilihanMode(i) as o (o.v)}
								<button
									type="button"
									class="px-4 py-2 text-sm font-semibold {m === o.v
										? 'bg-ink text-paper'
										: 'hover:bg-ink/5'}"
									aria-pressed={m === o.v}
									onclick={() => (mode[i.meta.kode] = o.v)}
								>
									{o.l}
								</button>
							{/each}
						</div>
					</div>
					{#if i.meta.deskripsi}<p class="mt-3 max-w-2xl text-muted">{i.meta.deskripsi}</p>{/if}

					<div class="mt-6">
						{#if m === 'tabel'}
							<BarNilai {baris} satuan={i.meta.satuan} nama={i.meta.nama} tabel desimal={des} />
						{:else if m === 'tren'}
							<TrenIndikator indikator={i} desimal={des} />
						{:else if jenis === 'titik'}
							<DotPlot {baris} satuan={i.meta.satuan} nama={i.meta.nama} desimal={des} />
						{:else if jenis === 'peta'}
							<PetaSebaran {baris} satuan={i.meta.satuan} nama={i.meta.nama} desimal={des} />
						{:else if jenis === 'lolipop'}
							<Lolipop {baris} satuan={i.meta.satuan} nama={i.meta.nama} desimal={des} />
						{:else}
							<BarNilai {baris} satuan={i.meta.satuan} nama={i.meta.nama} desimal={des} />
						{/if}
					</div>
					<p class="mt-6 text-sm text-muted">{i.sumber[String(th)]}</p>
				</div>

				<aside class="h-fit space-y-4 rounded-panel border border-line bg-surface p-5">
					{#if m !== 'tren' && tahun.length > 1}
						<div>
							<p class="text-sm text-muted">Tahun</p>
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
								<dt class="text-muted">Tertinggi</dt>
								<dd class="num text-xl font-semibold">
									{fmt(tinggi.nilai, des)}
									<span class="font-sans text-sm font-normal text-muted">, {tinggi.nama}</span>
								</dd>
							</div>
							<div>
								<dt class="text-muted">Terendah</dt>
								<dd class="num text-xl font-semibold">
									{fmt(rendah.nilai, des)}
									<span class="font-sans text-sm font-normal text-muted">, {rendah.nama}</span>
								</dd>
							</div>
							{#if jenis === 'titik'}
								<div>
									<dt class="text-muted">Median kecamatan</dt>
									<dd class="num text-xl font-semibold">
										{fmt(median(baris.map((b) => b.nilai)), des)}
									</dd>
								</div>
							{/if}
						</dl>
					{/if}
					<p class="text-sm leading-snug text-muted">
						{#if m === 'tren'}
							{tahun.length} tahun data, {tahun[0]} sampai {tahun.at(-1)}.
						{:else if tahun.length >= 3}
							Tersedia untuk {tahun.length} tahun. Pilih Tren untuk melihat perubahannya.
						{:else if tahun.length === 2}
							Tersedia untuk dua tahun.
						{:else}
							Hanya tersedia untuk satu tahun.
						{/if}
					</p>
				</aside>
			</section>
		{/each}
	</div>
</main>
