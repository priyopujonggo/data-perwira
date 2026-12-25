<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import { terlihat } from '#lib/actions/terlihat';
	import PuzzleMap from '#lib/components/PuzzleMap.svelte';
	import RankBars from '#lib/components/RankBars.svelte';
	import Treemap from '#lib/components/Treemap.svelte';
	import Tren from '#lib/components/Tren.svelte';
	import IconBack from '~icons/material-symbols/arrow-back-rounded';
	import IconNext from '~icons/material-symbols/arrow-forward-rounded';
	import IconShare from '~icons/material-symbols/image-rounded';
	import {
		kecamatan,
		kecamatanBySlug,
		kepadatanKabupaten,
		totalPenduduk,
		totalLuas,
		terpadat,
		terjarang,
		fmt,
		fmtPersen,
		deret,
		perubahan,
		perubahanKabupaten,
		periodeOpsi,
		jenisData,
		TAHUN_DATA
	} from '#lib/data/kecamatan';

	let { data }: PageProps = $props();
	const k = $derived(kecamatanBySlug(data.slug)!);
	let hovered = $state<string | null>(null);
	let mulaiPuzzle = $state(false);

	const buka = (nama: string) => {
		const t = kecamatan.find((x) => x.nama === nama);
		if (t && t.slug !== data.slug) void goto(resolve('/kecamatan/[slug]', { slug: t.slug }));
	};

	const rasio = $derived(k.kepadatan / kepadatanKabupaten);
	const porsiPenduduk = $derived((k.penduduk / totalPenduduk) * 100);
	const porsiLuas = $derived((k.luas / totalLuas) * 100);
	const sebelum = $derived(kecamatan[k.rank - 2]);
	const sesudah = $derived(kecamatan[k.rank]);

	// Tren penduduk antar tahun
	const titik = $derived(deret(k.kode));
	const langkah = $derived(
		periodeOpsi.slice(0, titik.length - 1).map((p) => {
			const r = perubahan(p.dari, p.ke).find((x) => x.kode === k.kode)!;
			const kab = perubahanKabupaten(p.dari, p.ke);
			const selisihLaju = r.pertahun - kab.pertahun;
			return {
				...p,
				r,
				kab,
				banding:
					Math.abs(selisihLaju) < 0.1
						? 'hampir sama dengan'
						: selisihLaju > 0
							? 'lebih cepat dari'
							: 'lebih lambat dari',
				proyeksi: jenisData(p.ke) === 'proyeksi' || jenisData(p.dari) === 'proyeksi'
			};
		})
	);

	const banding = $derived(
		rasio >= 1
			? `${fmt(rasio, 1)}× rata-rata kabupaten (${fmt(kepadatanKabupaten)})`
			: `${fmt(rasio * 100)}% dari rata-rata kabupaten (${fmt(kepadatanKabupaten)})`
	);
	const konsentrasi = $derived(
		porsiPenduduk > porsiLuas * 1.05
			? 'penduduknya lebih menumpuk daripada porsi luas wilayahnya'
			: porsiPenduduk < porsiLuas * 0.95
				? 'wilayahnya lebih luas daripada porsi penduduknya'
				: 'porsi penduduk dan porsi luasnya hampir sama'
	);
</script>

<svelte:head>
	<title>Kec. {k.nama} · Data Purbalingga</title>
	<meta
		name="description"
		content="Kecamatan {k.nama}, Purbalingga: {fmt(
			k.kepadatan
		)} jiwa per km², peringkat {k.rank} dari 18 kecamatan (data {TAHUN_DATA})."
	/>
	<meta
		property="og:title"
		content="Kec. {k.nama} · {fmt(k.kepadatan)} jiwa/km² · Data Purbalingga"
	/>
	<meta
		property="og:description"
		content="Peringkat {k.rank} dari 18 kecamatan di Kabupaten Purbalingga (data {TAHUN_DATA})."
	/>
	<meta property="og:type" content="website" />
</svelte:head>

<section class="border-b border-line">
	<div class="mx-auto max-w-[1200px] px-6 pt-28 pb-14 lg:pt-32">
		<a
			href="{resolve('/')}#kependudukan"
			class="kicker inline-flex items-center gap-2 text-muted hover:text-ink"
		>
			<IconBack class="size-4" /> Semua kecamatan
		</a>

		<div class="mt-8 grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
			<div>
				<p class="kicker inline-block border-2 border-ink px-3 py-1">
					Peringkat {k.rank} dari 18 · data {TAHUN_DATA}
				</p>
				<h1
					class="mt-5 text-[clamp(48px,8vw,112px)] leading-[0.9] font-extrabold tracking-[-0.04em]"
				>
					Kec.<br />{k.nama}
				</h1>
				<p
					class="num mt-8 text-[clamp(72px,12vw,160px)] leading-[0.9] font-medium tracking-[-0.07em] text-signal"
				>
					{fmt(k.kepadatan)}
				</p>
				<p class="num mt-3 text-sm text-muted">jiwa per km² · {banding}</p>
				<a
					href={resolve('/kartu/[slug]', { slug: k.slug })}
					class="kicker mt-8 inline-flex items-center gap-2 border border-line px-4 py-2.5 hover:border-ink"
				>
					<IconShare class="size-4" /> Buka kartu untuk dibagikan
				</a>
			</div>
			<div {@attach terlihat(() => (mulaiPuzzle = true))}>
				<PuzzleMap
					selected={k.nama}
					{hovered}
					mulai={mulaiPuzzle}
					onselect={buka}
					onhover={(n: string | null) => (hovered = n)}
				/>
				<p class="kicker mt-4 text-center text-muted">
					Klik kecamatan lain untuk berpindah halaman
				</p>
			</div>
		</div>
	</div>
</section>

<section class="border-b border-line">
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<h2 class="text-[clamp(32px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]">
			Artinya begini
		</h2>
		<div class="mt-10 grid gap-4 md:grid-cols-3">
			<article class="border-2 border-ink bg-surface p-6">
				<p class="kicker inline-block bg-cobalt px-2 py-0.5 text-on-cobalt">Kepadatan</p>
				<p class="mt-4 text-lg leading-snug">
					Rata-rata, tiap 1 km² di Kec. {k.nama} dihuni sekitar
					<strong class="num">{fmt(k.kepadatan)}</strong>
					orang. Itu
					{banding}.
				</p>
			</article>
			<article class="border-2 border-ink bg-surface p-6">
				<p class="kicker inline-block bg-signal px-2 py-0.5 text-on-signal">Penduduk</p>
				<p class="mt-4 text-lg leading-snug">
					Dari tiap 100 penduduk Purbalingga, sekitar <strong class="num">
						{fmt(porsiPenduduk, 1)}
					</strong>
					tinggal di sini. Luasnya
					{fmt(porsiLuas, 1)}% dari wilayah kabupaten, jadi {konsentrasi}.
				</p>
			</article>
			<article class="border-2 border-ink bg-surface p-6">
				<p class="kicker inline-block bg-sun px-2 py-0.5 text-on-sun">Peringkat</p>
				<p class="mt-4 text-lg leading-snug">
					Urutan <strong class="num">{k.rank}</strong> dari 18. Terpadat: {terpadat.nama} ({fmt(
						terpadat.kepadatan
					)}), terjarang:
					{terjarang.nama} ({fmt(terjarang.kepadatan)}).
				</p>
			</article>
		</div>
		<p class="mt-6 max-w-3xl text-sm text-muted">
			Catatan: ini rata-rata satu kecamatan utuh, jadi tidak memperlihatkan perbedaan antar-desa di
			dalamnya. Jumlah penduduk bersumber dari data {TAHUN_DATA}; angka saat ini bisa berbeda.
		</p>
	</div>
</section>

{#if titik.length > 1}
	<section class="border-b border-line">
		<div class="mx-auto max-w-[1200px] px-6 py-16">
			<h2 class="text-[clamp(32px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]">
				Penduduk dari waktu ke waktu
			</h2>
			<div class="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
				<div>
					<Tren {titik} nama="Kec. {k.nama}" />
					<a
						href={resolve('/kartu/tumbuh/[slug]', { slug: k.slug })}
						class="kicker mt-6 inline-flex items-center gap-2 border-2 border-ink px-4 py-2.5 hover:bg-ink hover:text-paper"
					>
						<IconShare class="size-4" /> Kartu pertumbuhan untuk dibagikan
					</a>
				</div>
				<div class="space-y-4">
					{#each langkah as l (l.value)}
						<article class="border-2 border-ink bg-surface p-5">
							<p class="kicker inline-block bg-iris px-2 py-0.5 text-on-iris">
								{l.dari} → {l.ke}
							</p>
							<p class="mt-3 text-lg leading-snug">
								<strong class="num">{l.r.selisih > 0 ? '+' : ''}{fmt(l.r.selisih)}</strong> jiwa (<span
									class="num"
								>
									{fmtPersen(l.r.persen)}
								</span>), rata-rata
								<span class="num">{fmtPersen(l.r.pertahun, 2)}</span> per tahun. Itu {l.banding}
								rata-rata kabupaten (<span class="num">{fmtPersen(l.kab.pertahun, 2)}</span>),
								urutan
								{l.r.rank} dari 18 dalam kecepatan tumbuh.
							</p>
							{#if l.proyeksi}
								<p class="mt-2 text-sm text-muted">
									Melibatkan angka proyeksi, bukan hasil sensus.
								</p>
							{/if}
						</article>
					{/each}
				</div>
			</div>
		</div>
	</section>
{/if}

<section class="border-b border-line">
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<h2 class="text-[clamp(32px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]">
			Dibanding kecamatan lain
		</h2>
		<div class="mt-10 max-w-4xl">
			<RankBars
				selected={k.nama}
				{hovered}
				onselect={buka}
				onhover={(n: string | null) => (hovered = n)}
			/>
		</div>
	</div>
</section>

<section class="bg-sun text-on-sun">
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<h2 class="text-[clamp(32px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]">
			Angka lengkap
		</h2>
		<div class="mt-10 grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-start">
			<dl class="grid grid-cols-2 border-t-2 border-on-sun">
				{#each [{ l: 'Kepadatan', v: fmt(k.kepadatan), s: `jiwa/km² · #${k.rank} dari 18` }, { l: `Penduduk ${TAHUN_DATA}`, v: fmt(k.penduduk), s: `${fmt(porsiPenduduk, 1)}% kabupaten` }, { l: 'Luas wilayah', v: fmt(k.luas, 1), s: `km² · ${fmt(porsiLuas, 1)}% kabupaten` }, { l: 'Jumlah desa', v: '—', s: 'menunggu data BPS' }] as c, i (c.l)}
					<div class="border-b-2 border-on-sun py-5 {i % 2 ? 'border-l-2 pl-5' : 'pr-5'}">
						<dt class="kicker opacity-70">{c.l}</dt>
						<dd
							class="num mt-2 text-[clamp(28px,4vw,48px)] leading-none font-medium tracking-[-0.05em]"
						>
							{c.v}
						</dd>
						<dd class="num mt-1 text-xs opacity-75">{c.s}</dd>
					</div>
				{/each}
			</dl>
			<div>
				<p class="kicker mb-3 opacity-70">Sebaran penduduk · luas ubin sebanding jumlah penduduk</p>
				<Treemap
					selected={k.nama}
					{hovered}
					onselect={buka}
					onhover={(n: string | null) => (hovered = n)}
				/>
			</div>
		</div>
	</div>
</section>

<nav class="border-b border-line" aria-label="Kecamatan berikutnya menurut peringkat">
	<div class="mx-auto grid max-w-[1200px] grid-cols-2">
		{#if sebelum}
			<a
				href={resolve('/kecamatan/[slug]', { slug: sebelum.slug })}
				class="group border-r border-line p-6 hover:bg-surface sm:p-10"
			>
				<span class="kicker flex items-center gap-2 text-muted">
					<IconBack class="size-4" /> Lebih padat · #{sebelum.rank}
				</span>
				<span class="mt-2 block text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
					{sebelum.nama}
				</span>
			</a>
		{:else}
			<span class="border-r border-line p-6 sm:p-10">
				<span class="kicker text-muted">Terpadat di kabupaten</span>
			</span>
		{/if}
		{#if sesudah}
			<a
				href={resolve('/kecamatan/[slug]', { slug: sesudah.slug })}
				class="group p-6 text-right hover:bg-surface sm:p-10"
			>
				<span class="kicker flex items-center justify-end gap-2 text-muted">
					Lebih lengang · #{sesudah.rank}
					<IconNext class="size-4" />
				</span>
				<span class="mt-2 block text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
					{sesudah.nama}
				</span>
			</a>
		{:else}
			<span class="p-6 text-right sm:p-10">
				<span class="kicker text-muted">Terjarang di kabupaten</span>
			</span>
		{/if}
	</div>
</nav>
