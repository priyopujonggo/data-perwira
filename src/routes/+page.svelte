<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import LatarPeta from '#lib/components/LatarPeta.svelte';
	import PuzzleMap from '#lib/components/PuzzleMap.svelte';
	import RankBars from '#lib/components/RankBars.svelte';
	import Treemap from '#lib/components/Treemap.svelte';
	import HeroBumi from '#lib/components/HeroBumi.svelte';
	import Select from '#lib/components/Select.svelte';
	import ChangeBars from '#lib/components/ChangeBars.svelte';
	import { muncul } from '#lib/actions/muncul';
	import { terlihat } from '#lib/actions/terlihat';
	import IconArrow from '~icons/material-symbols/arrow-forward-rounded';
	import IconTable from '~icons/material-symbols/table-rows-rounded';
	import IconChart from '~icons/material-symbols/bar-chart-rounded';
	import IconGroups from '~icons/material-symbols/groups-rounded';
	import IconMap from '~icons/material-symbols/map-rounded';
	import IconSchool from '~icons/material-symbols/school-rounded';
	import IconBank from '~icons/material-symbols/account-balance-rounded';
	import { topikList } from '#lib/data/indikator';
	import {
		kecamatan,
		terpadat,
		kepadatanKabupaten,
		fmt,
		TAHUN_DATA,
		totalPenduduk,
		totalLuas,
		tigaTerpadat,
		periodeOpsi,
		perubahan,
		perubahanKabupaten,
		fmtPersen,
		jenisData
	} from '#lib/data/kecamatan';

	let selected = $state(terpadat.nama);
	let hovered = $state<string | null>(null);
	// Peta dirakit dan angka dihitung naik hanya setelah bagian ini discroll ke layar
	let puzzleTerlihat = $state(false);
	// Pembuka (bumi menyatu jadi peta) harus selesai dulu, kecuali pembaca sudah menggulir melewatinya
	let bumiSelesai = $state(false);
	const mulaiPuzzle = $derived(puzzleTerlihat && bumiSelesai);
	let tabel = $state(false);

	const aktifNama = $derived(hovered ?? selected);
	const aktif = $derived(kecamatan.find((k) => k.nama === aktifNama)!);
	const terpilih = $derived(kecamatan.find((k) => k.nama === selected)!);
	const kali = $derived(fmt(aktif.kepadatan / kepadatanKabupaten, 1));
	const rasio = fmt(kecamatan[0].kepadatan / kecamatan[1].kepadatan, 1);

	// Angka besar menghitung naik saat peta menyatu; hover/pilih = transisi singkat
	let tampil = $state(0);
	let sudahMulai = false;
	$effect(() => {
		if (!mulaiPuzzle) return;
		const target = aktif.kepadatan;
		const awal = !sudahMulai;
		sudahMulai = true;
		const mulai = awal ? 0 : untrack(() => tampil);
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			tampil = target;
			return;
		}
		const dur = awal ? 1600 : 450;
		const delay = awal ? 700 : 0;
		const t0 = performance.now();
		let raf = 0;
		const step = (t: number) => {
			const p = Math.min(1, Math.max(0, (t - t0 - delay) / dur));
			tampil = Math.round(mulai + (target - mulai) * (1 - Math.pow(1 - p, 3)));
			if (p < 1) raf = requestAnimationFrame(step);
		};
		if (awal) tampil = 0;
		raf = requestAnimationFrame(step);
		return () => cancelAnimationFrame(raf);
	});

	const ada_ = (t: string) => topikList.includes(t);
	const topik = [
		{
			n: '01',
			nama: 'Kependudukan',
			kelas: 'bg-signal text-on-signal',
			ikon: IconGroups,
			siap: true,
			anchor: 'kependudukan'
		},
		{
			n: '02',
			nama: 'Wilayah',
			kelas: 'bg-cobalt text-on-cobalt',
			ikon: IconMap,
			siap: true,
			anchor: 'wilayah'
		},
		{
			n: '03',
			nama: 'Pendidikan',
			kelas: 'bg-sun text-on-sun',
			ikon: IconSchool,
			siap: ada_('pendidikan'),
			topik: 'pendidikan'
		},
		{
			n: '04',
			nama: 'Anggaran',
			kelas: 'bg-iris text-on-iris',
			ikon: IconBank,
			siap: false,
			anchor: ''
		}
	];

	// Perubahan penduduk antar tahun (hanya tampil bila data punya >= 2 tahun)
	const ada = periodeOpsi.length > 0;
	let periodeVal = $state(periodeOpsi[periodeOpsi.length - 1]?.value ?? '');
	let metrik = $state<'persen' | 'jiwa'>('persen');
	let tabelUbah = $state(false);
	const periode = $derived(periodeOpsi.find((p) => p.value === periodeVal) ?? periodeOpsi[0]);
	const baris = $derived(perubahan(periode.dari, periode.ke));
	const kab = $derived(perubahanKabupaten(periode.dari, periode.ke));
	const lama = $derived(periode.ke - periode.dari);
	const tercepat = $derived(baris[0]);
	const terlambat = $derived(baris[baris.length - 1]);
	const menyusut = $derived(baris.filter((r) => r.selisih < 0).length);
	const barisAktif = $derived(baris.find((r) => r.nama === aktifNama) ?? baris[0]);
	const proyeksiDalam = $derived(
		[periode.dari, periode.ke].filter((t) => jenisData(t) === 'proyeksi')
	);
	const opsiPeriode = periodeOpsi.map((p) => ({ value: p.value, label: p.label }));
	const tanda = (n: number) => (n > 0 ? '+' : '');

	const opsiKecamatan = [...kecamatan]
		.sort((a, b) => a.nama.localeCompare(b.nama))
		.map((k) => ({ value: k.nama, label: `Kec. ${k.nama}` }));
</script>

<!-- 1 · Pembuka: judul + kartu angka, bumi menyatu jadi peta Purbalingga di latar -->
<section id="beranda" class="relative isolate">
	<HeroBumi onselesai={() => (bumiSelesai = true)} />
	<div
		class="mx-auto flex min-h-svh max-w-[1200px] flex-col justify-between gap-10 px-6 pt-28 pb-8 lg:justify-center lg:gap-12 lg:pt-32 lg:pb-14"
	>
		<h1 class="text-[clamp(56px,7.2vw,104px)] leading-[0.88] font-extrabold tracking-[-0.045em]">
			Purbalingga<br />Perwira
		</h1>

		<dl class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex lg:w-fit">
			{#each [{ v: fmt(totalPenduduk), l: `Penduduk tercatat ${TAHUN_DATA}` }, { v: '18', l: 'Kecamatan' }, { v: fmt(totalLuas, 1), l: 'Kilometer persegi' }] as s, i (s.l)}
				<div
					class="rounded-2xl border border-line bg-surface/70 p-4 backdrop-blur-md sm:p-5 {i === 0
						? 'col-span-2 sm:col-span-1'
						: ''}"
				>
					<dd class="num text-[clamp(26px,2.8vw,36px)] leading-none font-medium tracking-[-0.04em]">
						{s.v}
					</dd>
					<dt class="kicker mt-2 text-muted">{s.l}</dt>
				</div>
			{/each}
		</dl>
	</div>
</section>

<!-- 2 · Kepadatan: angka besar + peta dalam kartu dengan keterangan melayang -->
<section class="py-16 lg:py-24" aria-label="Kepadatan penduduk per kecamatan">
	<div
		class="mx-auto grid max-w-[1200px] items-center gap-10 px-6 lg:grid-cols-2 lg:gap-16"
		{@attach terlihat(() => (puzzleTerlihat = true))}
	>
		<div>
			<p class="kicker text-muted">
				<span
					class="mr-2 inline-block size-2.5 align-middle"
					style="background:{aktif.nama === selected ? 'var(--t-signal)' : 'var(--t-cobalt)'}"
				></span>
				Kec. {aktif.nama} · peringkat {aktif.rank} dari 18
			</p>
			<p
				class="num mt-2 text-[clamp(88px,13vw,176px)] leading-[0.9] font-medium tracking-[-0.07em] text-signal"
				aria-live="polite"
			>
				{fmt(tampil)}
			</p>
			<p class="num mt-3 text-base text-muted">
				jiwa per km² · {kali}× rata-rata kabupaten ({fmt(kepadatanKabupaten)})
			</p>
			<a
				href={resolve('/kecamatan/[slug]', { slug: aktif.slug })}
				class="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-paper hover:opacity-85"
			>
				Buka halaman Kec. {aktif.nama}
				<IconArrow class="size-4" />
			</a>
		</div>

		<div class="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 sm:p-8">
			<LatarPeta />
			<PuzzleMap
				{selected}
				{hovered}
				mulai={mulaiPuzzle}
				tooltip
				onselect={(n: string) => (selected = n)}
				onhover={(n: string | null) => (hovered = n)}
			/>
		</div>
	</div>
</section>

<!-- 2 · Kependudukan: bar isometrik + kartu anotasi -->
<section id="kependudukan">
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<h2 class="text-[clamp(36px,8vw,104px)] leading-[0.9] font-extrabold tracking-[-0.04em]">
			<span
				{@attach muncul({ jenis: 'sapu' })}
				class="inline-block bg-signal px-4 py-1 text-on-signal"
			>
				Kependudukan
			</span>
		</h2>
		<p {@attach muncul({ delay: 150 })} class="mt-5 max-w-xl text-lg leading-snug text-muted">
			Kepadatan berarti penduduk dibagi luas wilayah. Wilayah yang luas belum tentu padat, dan
			sebaliknya.
		</p>

		<div class="mt-12 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
			<RankBars
				{selected}
				{hovered}
				{tabel}
				onselect={(n: string) => (selected = n)}
				onhover={(n: string | null) => (hovered = n)}
			/>

			<aside class="lg:sticky lg:top-6 lg:self-start" aria-label="Catatan grafik">
				<div
					{@attach muncul({ jenis: 'zoom', delay: 200 })}
					class="border-2 border-ink bg-surface p-6"
				>
					<p class="kicker inline-block bg-cobalt px-2 py-0.5 text-on-cobalt">Kepadatan</p>
					<p class="mt-4 text-2xl leading-tight font-extrabold tracking-[-0.03em]">
						Kec. {kecamatan[0].nama}
						{rasio}× lebih padat daripada peringkat kedua, {kecamatan[1].nama}.
					</p>
					<dl class="mt-5 space-y-2 border-t border-line pt-4 text-sm">
						<div class="flex justify-between gap-4">
							<dt class="text-muted">Dipilih</dt>
							<dd class="font-semibold">Kec. {aktif.nama}</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-muted">Kepadatan</dt>
							<dd class="num">{fmt(aktif.kepadatan)} jiwa/km²</dd>
						</div>
						<div class="flex justify-between gap-4">
							<dt class="text-muted">Dibanding rata-rata</dt>
							<dd class="num">{kali}×</dd>
						</div>
					</dl>
					<button
						type="button"
						class="kicker mt-6 flex w-full items-center justify-center gap-2 bg-ink px-4 py-3 text-paper hover:opacity-90"
						aria-pressed={tabel}
						onclick={() => (tabel = !tabel)}
					>
						{#if tabel}<IconChart class="size-4" /> Lihat grafik{:else}<IconTable class="size-4" /> Lihat
							tabel data{/if}
					</button>
					<a
						href={resolve('/kecamatan/[slug]', { slug: aktif.slug })}
						class="kicker mt-3 flex w-full items-center justify-center gap-2 border-2 border-ink px-4 py-3 hover:bg-ink hover:text-paper"
					>
						Buka halaman Kec. {aktif.nama}
						<IconArrow class="size-4" />
					</a>
				</div>
			</aside>
		</div>
	</div>
</section>

{#if ada}
	<!-- 2b · Perubahan penduduk antar tahun -->
	<section id="perubahan" class="bg-surface/60">
		<div class="mx-auto max-w-[1200px] px-6 py-16">
			<h2 class="text-[clamp(36px,8vw,104px)] leading-[0.9] font-extrabold tracking-[-0.04em]">
				<span
					{@attach muncul({ jenis: 'sapu' })}
					class="inline-block bg-iris px-4 py-1 text-on-iris"
				>
					Perubahan
				</span>
			</h2>
			<p {@attach muncul({ delay: 150 })} class="mt-5 max-w-xl text-lg leading-snug text-muted">
				Penduduk tiap kecamatan tidak bergerak sama cepat. Pilih rentang tahun untuk melihat siapa
				yang bertambah, siapa yang berkurang.
			</p>

			<div {@attach muncul()} class="mt-10 flex flex-wrap items-end gap-6">
				<div>
					<span class="kicker block text-muted">Rentang tahun</span>
					<div class="mt-2">
						<Select
							bind:value={periodeVal}
							opsi={opsiPeriode}
							label="Rentang tahun"
							class="w-72 border-2 border-ink bg-paper px-4 py-3 text-lg font-semibold text-ink hover:bg-ink/5 data-[state=open]:bg-ink/5"
						/>
					</div>
				</div>
				<div role="group" aria-label="Ukuran perubahan" class="flex border-2 border-ink">
					{#each [{ v: 'persen', l: 'Persen' }, { v: 'jiwa', l: 'Jiwa' }] as m (m.v)}
						<button
							type="button"
							class="kicker px-4 py-3 {metrik === m.v ? 'bg-ink text-paper' : 'hover:bg-ink/5'}"
							aria-pressed={metrik === m.v}
							onclick={() => (metrik = m.v as 'persen' | 'jiwa')}
						>
							{m.l}
						</button>
					{/each}
				</div>
			</div>

			<div class="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
				<ChangeBars
					{baris}
					{metrik}
					{selected}
					{hovered}
					tabel={tabelUbah}
					dari={periode.dari}
					ke={periode.ke}
					onselect={(n: string) => (selected = n)}
					onhover={(n: string | null) => (hovered = n)}
				/>

				<aside class="lg:sticky lg:top-6 lg:self-start" aria-label="Catatan grafik perubahan">
					<div
						{@attach muncul({ jenis: 'zoom', delay: 200 })}
						class="border-2 border-ink bg-surface p-6"
					>
						<p class="kicker inline-block bg-iris px-2 py-0.5 text-on-iris">
							{periode.dari} → {periode.ke}
						</p>
						<p class="mt-4 text-2xl leading-tight font-extrabold tracking-[-0.03em]">
							Kec. {tercepat.nama} tumbuh paling cepat: {fmtPersen(tercepat.persen)} dalam {lama} tahun.
						</p>
						<p class="mt-3 text-base leading-snug">
							{#if terlambat.persen < 0}
								Paling dalam menyusut: Kec. {terlambat.nama} ({fmtPersen(terlambat.persen)}).
							{:else}
								Paling lambat: Kec. {terlambat.nama} ({fmtPersen(terlambat.persen)}).
							{/if}
							{#if menyusut > 0}
								{menyusut} dari 18 kecamatan berkurang penduduknya.
							{:else}
								Semua kecamatan bertambah penduduknya.
							{/if}
						</p>
						<dl class="mt-5 space-y-2 border-t border-line pt-4 text-sm">
							<div class="flex justify-between gap-4">
								<dt class="text-muted">Kabupaten</dt>
								<dd class="num">
									{fmt(kab.dari)} → {fmt(kab.ke)} ({fmtPersen(kab.persen)})
								</dd>
							</div>
							<div class="flex justify-between gap-4">
								<dt class="text-muted">Dipilih</dt>
								<dd class="font-semibold">Kec. {barisAktif.nama}</dd>
							</div>
							<div class="flex justify-between gap-4">
								<dt class="text-muted">Selisih</dt>
								<dd class="num">{tanda(barisAktif.selisih)}{fmt(barisAktif.selisih)} jiwa</dd>
							</div>
							<div class="flex justify-between gap-4">
								<dt class="text-muted">Per tahun</dt>
								<dd class="num">{fmtPersen(barisAktif.pertahun, 2)}</dd>
							</div>
						</dl>
						{#if proyeksiDalam.length > 0}
							<p class="mt-4 border-l-4 border-sun pl-3 text-sm leading-snug text-muted">
								Angka {proyeksiDalam.join(' dan ')} adalah proyeksi BPS (perkiraan), bukan hasil pencacahan
								langsung. Perubahan di sini mengikuti asumsi proyeksi itu.
							</p>
						{/if}
						<button
							type="button"
							class="kicker mt-6 flex w-full items-center justify-center gap-2 bg-ink px-4 py-3 text-paper hover:opacity-90"
							aria-pressed={tabelUbah}
							onclick={() => (tabelUbah = !tabelUbah)}
						>
							{#if tabelUbah}<IconChart class="size-4" /> Lihat grafik{:else}<IconTable
									class="size-4"
								/> Lihat tabel data{/if}
						</button>
					</div>
				</aside>
			</div>
		</div>
	</section>
{/if}

<!-- 3 · Kutipan besar, dihitung dari data -->
<section>
	<div {@attach muncul({ jenis: 'zoom' })} class="mx-auto max-w-[1000px] px-6 py-20 text-center">
		<p class="text-[clamp(26px,4.2vw,52px)] leading-[1.12] font-extrabold tracking-[-0.03em]">
			“{fmt(tigaTerpadat.pendudukPersen, 0)}% penduduk tinggal di tiga kecamatan terpadat, yang
			hanya mencakup
			{fmt(tigaTerpadat.luasPersen, 0)}% luas wilayah.”
		</p>
		<p class="kicker mt-6 text-muted">
			{tigaTerpadat.nama.join(' · ')} · dihitung dari data {TAHUN_DATA}
		</p>
	</div>
</section>

<!-- 4 · Wilayah: pita kuning, profil + treemap -->
<section id="wilayah" class="bg-sun text-on-sun">
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<div {@attach muncul()} class="flex flex-wrap items-end justify-between gap-6">
			<h2 class="text-[clamp(36px,8vw,104px)] leading-[0.9] font-extrabold tracking-[-0.04em]">
				Wilayah
			</h2>
			<div>
				<span class="kicker block opacity-70" id="label-kec">Ganti kecamatan</span>
				<div class="mt-2">
					<Select
						bind:value={selected}
						opsi={opsiKecamatan}
						label="Ganti kecamatan"
						class="w-64 border-2 border-on-sun bg-transparent px-4 py-3 text-lg font-semibold text-on-sun hover:bg-on-sun/10 data-[state=open]:bg-on-sun/10"
					/>
				</div>
			</div>
		</div>

		<div class="mt-10 grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-start">
			<div {@attach muncul()}>
				<h3 class="text-3xl font-extrabold tracking-[-0.03em]">Kec. {terpilih.nama}</h3>
				<a
					href={resolve('/kecamatan/[slug]', { slug: terpilih.slug })}
					class="kicker mt-3 inline-flex items-center gap-2 border-b-2 border-on-sun pb-0.5 hover:opacity-70"
				>
					Halaman lengkap + kartu bagikan <IconArrow class="size-4" />
				</a>
				<dl class="mt-6 grid grid-cols-2 border-t-2 border-on-sun">
					{#each [{ l: 'Kepadatan', v: fmt(terpilih.kepadatan), s: `jiwa/km² · #${terpilih.rank} dari 18` }, { l: `Penduduk ${TAHUN_DATA}`, v: fmt(terpilih.penduduk), s: `${fmt((terpilih.penduduk / totalPenduduk) * 100, 1)}% kabupaten` }, { l: 'Luas wilayah', v: fmt(terpilih.luas, 1), s: `km² · ${fmt((terpilih.luas / totalLuas) * 100, 1)}% kabupaten` }, { l: 'Dibanding rata-rata', v: `${fmt(terpilih.kepadatan / kepadatanKabupaten, 1)}×`, s: `kepadatan kabupaten (${fmt(kepadatanKabupaten)})` }] as c, i (c.l)}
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
			</div>

			<div {@attach muncul({ delay: 150 })}>
				<p class="kicker mb-3 opacity-70">Sebaran penduduk · luas ubin sebanding jumlah penduduk</p>
				<Treemap
					{selected}
					{hovered}
					onselect={(n: string) => (selected = n)}
					onhover={(n: string | null) => (hovered = n)}
				/>
			</div>
		</div>
	</div>
</section>

<!-- 5 · Topik data -->
<section>
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<h2
			{@attach muncul()}
			class="text-[clamp(32px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]"
		>
			Jelajahi topik
		</h2>
		<ul
			{@attach muncul({ urut: true, jenis: 'zoom', jeda: 90 })}
			class="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4"
		>
			{#each topik as t (t.n)}
				{const Ikon = $derived(t.ikon)}
				<li
					class="relative aspect-square {t.kelas} {t.siap ? 'hover:brightness-110' : 'opacity-60'}"
				>
					{#if t.siap}
						<!-- eslint-disable svelte/no-navigation-without-resolve -- resolve() ada di dalam ekspresi -->
						<a
							href={t.topik
								? resolve('/topik/[topik]', { topik: t.topik })
								: `${resolve('/')}#${t.anchor}`}
							class="absolute inset-0 block p-5"
						>
							<span class="num text-sm opacity-80">{t.n}</span>
							<Ikon
								class="absolute bottom-12 left-4 size-8 opacity-90 sm:bottom-16 sm:left-5 sm:size-14"
							/>
							<span
								class="absolute bottom-4 left-4 text-[clamp(0.9rem,4.6vw,1.5rem)] font-extrabold tracking-[-0.03em] sm:bottom-5 sm:left-5 sm:text-3xl"
							>
								{t.nama}
							</span>
							<IconArrow class="absolute top-5 right-5 size-5" />
						</a>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{:else}
						<div class="absolute inset-0 p-5">
							<span class="num text-sm opacity-80">{t.n}</span>
							<Ikon
								class="absolute bottom-12 left-4 size-8 opacity-90 sm:bottom-16 sm:left-5 sm:size-14"
							/>
							<span
								class="absolute bottom-4 left-4 text-[clamp(0.9rem,4.6vw,1.5rem)] font-extrabold tracking-[-0.03em] sm:bottom-5 sm:left-5 sm:text-3xl"
							>
								{t.nama}
							</span>
							<span class="kicker absolute top-5 right-5 border border-current px-2 py-0.5">
								Segera
							</span>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
</section>
