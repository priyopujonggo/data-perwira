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
	import {
		barisTahun,
		indikatorTopik,
		namaTopik,
		semuaIndikator,
		tahunIndikator,
		topikList,
		type Indikator
	} from '#lib/data/indikator';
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
	let slotPeta = $state<HTMLElement | null>(null);

	const aktifNama = $derived(hovered ?? selected);
	const aktif = $derived(kecamatan.find((k) => k.nama === aktifNama)!);
	const terpilih = $derived(kecamatan.find((k) => k.nama === selected)!);
	const kali = $derived(fmt(aktif.kepadatan / kepadatanKabupaten, 1));
	const rasio = fmt(kecamatan[0].kepadatan / kecamatan[1].kepadatan, 1);
	const banding = $derived(aktif.kepadatan / kepadatanKabupaten);
	const sebut = (a: string[]) =>
		a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')}, dan ${a[a.length - 1]}`;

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

	// Kartu topik: satu angka utama + deretan batang mini (sebaran per kecamatan, urut terbesar)
	const norm = (a: number[]) => {
		const m = Math.max(...a, 1);
		return a.map((v) => v / m);
	};
	const kartuStatis = [
		{
			id: 'kependudukan',
			nama: 'Kependudukan',
			anchor: 'kependudukan',
			angka: fmt(totalPenduduk),
			ket: `penduduk tercatat, ${TAHUN_DATA}`,
			bar: norm(kecamatan.map((k) => k.penduduk).sort((a, b) => b - a))
		},
		{
			id: 'wilayah',
			nama: 'Wilayah',
			anchor: 'wilayah',
			angka: `${fmt(totalLuas, 1)} km²`,
			ket: 'luas wilayah, 18 kecamatan',
			bar: norm(kecamatan.map((k) => k.luas).sort((a, b) => b - a))
		}
	];
	function kartuTopik(id: string) {
		const i = indikatorTopik(id).find((x) => !x.meta.kode.startsWith('rasio_'));
		const th = i ? tahunIndikator(i).at(-1) : undefined;
		if (!i || th === undefined) return undefined;
		const baris = barisTahun(i, th);
		if (baris.length === 0) return undefined;
		const rataRata = /%|persen/i.test(i.meta.satuan);
		const total = baris.reduce((a, b) => a + b.nilai, 0);
		return {
			id,
			nama: namaTopik(id),
			topik: id,
			anchor: '',
			angka: fmt(rataRata ? total / baris.length : total, rataRata ? 1 : 0),
			ket: `${i.meta.nama.toLowerCase()}, ${th}`,
			bar: norm(baris.map((b) => b.nilai))
		};
	}
	const kartu = [
		...kartuStatis.map((k) => ({ ...k, topik: undefined as string | undefined })),
		...topikList.map(kartuTopik).filter((k) => k !== undefined)
	];

	const pintasan = kartu.map((k) => ({ id: k.id, nama: k.nama, topik: k.topik, anchor: k.anchor }));

	// Sorotan: kalimat dihitung dari data, bukan ditulis tangan
	const cari = (kode: string) => semuaIndikator.find((i) => i.meta.kode === kode);
	const jumlah = (i: Indikator, th: number) => barisTahun(i, th).reduce((a, b) => a + b.nilai, 0);
	const idTopik = (i: Indikator) => topikList.find((t) => indikatorTopik(t).includes(i)) ?? '';
	function deret(kode: string) {
		const i = cari(kode);
		if (!i) return undefined;
		const t = tahunIndikator(i);
		if (t.length < 2) return undefined;
		const [a, b] = [t[0], t[t.length - 1]];
		return { i, a, b, v0: jumlah(i, a), v1: jumlah(i, b) };
	}
	const sorotan = (() => {
		const hasil: { angka: string; teks: string; topik: string }[] = [];
		const padi = deret('padi_luas_panen');
		if (padi) {
			hasil.push({
				angka: fmtPersen((padi.v1 / padi.v0 - 1) * 100, 0),
				teks: `${padi.i.meta.nama}: ${fmt(padi.v0)} pada ${padi.a}, ${fmt(padi.v1)} pada ${padi.b} (${padi.i.meta.satuan}).`,
				topik: idTopik(padi.i)
			});
		}
		const murid = deret('murid_sd_mi');
		if (murid) {
			hasil.push({
				angka: fmtPersen((murid.v1 / murid.v0 - 1) * 100, 1),
				teks: `${murid.i.meta.nama}: ${fmt(murid.v0)} pada ${murid.a}, ${fmt(murid.v1)} pada ${murid.b} (${murid.i.meta.satuan}).`,
				topik: idTopik(murid.i)
			});
		}
		const guru = cari('guru_sd_mi');
		if (murid && guru) {
			const t = tahunIndikator(guru);
			const tahunBersama = [murid.a, murid.b].filter((x) => t.includes(x));
			if (tahunBersama.length === 2) {
				const r0 = murid.v0 / jumlah(guru, murid.a);
				const r1 = murid.v1 / jumlah(guru, murid.b);
				hasil.push({
					angka: `${fmt(r0, 1)} → ${fmt(r1, 1)}`,
					teks: `Rata-rata murid per guru SD/MI di seluruh kabupaten, ${murid.a} ke ${murid.b}.`,
					topik: idTopik(murid.i)
				});
			}
		}
		return hasil;
	})();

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
	<HeroBumi tempat={slotPeta} onselesai={() => (bumiSelesai = true)} />
	<div
		class="relative mx-auto grid min-h-[min(100svh,920px)] max-w-[1200px] content-center gap-x-10 gap-y-6 px-6 pt-28 pb-12 lg:grid-cols-[1.1fr_1fr] lg:gap-y-10 lg:pt-32"
	>
		<div class="lg:col-start-1 lg:row-start-1">
			<h1 class="text-[clamp(52px,7.2vw,104px)] leading-[0.88] font-extrabold tracking-[-0.045em]">
				Purbalingga<br />Perwira
			</h1>
			<p class="mt-5 max-w-md text-lg leading-snug text-muted">
				Data terbuka Kabupaten Purbalingga, dari penduduk sampai pertanian, dibaca per kecamatan.
			</p>
		</div>

		<!-- Penanda tempat peta berhenti; HeroBumi menggambar peta tepat di tengahnya -->
		<div
			bind:this={slotPeta}
			class="h-[clamp(220px,58vw,340px)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto lg:min-h-[420px]"
			aria-hidden="true"
		></div>

		<div class="lg:col-start-1 lg:row-start-2">
			<div class="flex flex-wrap gap-3">
				<a
					href="#topik"
					class="inline-flex items-center gap-2 rounded-card bg-signal px-5 py-3 text-sm font-bold text-on-signal hover:brightness-110"
				>
					Jelajahi topik
					<IconArrow class="size-4" />
				</a>
				<a
					href="#kepadatan"
					class="inline-flex items-center gap-2 rounded-card border-2 border-ink px-5 py-3 text-sm font-bold hover:bg-ink hover:text-paper"
				>
					Cari kecamatanmu di peta
				</a>
			</div>

			<dl class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex lg:w-fit">
				{#each [{ v: fmt(totalPenduduk), l: `Penduduk tercatat ${TAHUN_DATA}` }, { v: '18', l: 'Kecamatan' }, { v: fmt(totalLuas, 1), l: 'Kilometer persegi' }] as s, i (s.l)}
					<div
						class="rounded-2xl border border-line bg-surface/70 p-4 backdrop-blur-md sm:p-5 {i === 0
							? 'col-span-2 sm:col-span-1'
							: ''}"
					>
						<dd
							class="num text-[clamp(26px,2.8vw,36px)] leading-none font-medium tracking-[-0.04em]"
						>
							{s.v}
						</dd>
						<dt class="kicker mt-2 text-muted">{s.l}</dt>
					</div>
				{/each}
			</dl>

			<nav class="mt-8" aria-label="Pintasan topik">
				<p class="text-sm text-muted">Langsung ke topik</p>
				<ul class="mt-3 flex flex-wrap gap-2">
					{#each pintasan as t (t.id)}
						<li>
							<!-- eslint-disable svelte/no-navigation-without-resolve -- resolve() ada di dalam ekspresi -->
							<a
								href={t.topik
									? resolve('/topik/[topik]', { topik: t.topik })
									: `${resolve('/')}#${t.anchor}`}
								class="inline-block rounded-full border border-line bg-surface/70 px-4 py-2 text-sm font-semibold backdrop-blur-md hover:border-signal"
							>
								{t.nama}
							</a>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</li>
					{/each}
				</ul>
			</nav>
		</div>
	</div>
</section>

<!-- 2 · Topik data: pintu masuk utama, tepat di bawah pembuka -->
<section id="topik" aria-labelledby="h-topik">
	<div class="mx-auto max-w-[1200px] px-6 pt-4 pb-16 lg:pb-20">
		<h2
			id="h-topik"
			{@attach muncul()}
			class="text-[clamp(32px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]"
		>
			Jelajahi topik
		</h2>
		<p {@attach muncul({ delay: 100 })} class="mt-4 max-w-xl text-lg leading-snug text-muted">
			Pilih satu topik untuk melihat angkanya di tiap kecamatan.
		</p>
		<ul
			{@attach muncul({ urut: true, jenis: 'zoom', jeda: 90 })}
			class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
		>
			{#each kartu as t (t.id)}
				<li>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- resolve() ada di dalam ekspresi -->
					<a
						href={t.topik
							? resolve('/topik/[topik]', { topik: t.topik })
							: `${resolve('/')}#${t.anchor}`}
						class="group flex h-full flex-col rounded-panel border border-line bg-surface p-5 transition-colors hover:border-signal"
					>
						<span class="flex items-center justify-between gap-3">
							<span class="text-lg font-extrabold tracking-[-0.02em]">{t.nama}</span>
							<IconArrow
								class="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-signal"
							/>
						</span>
						<span class="num mt-5 text-3xl font-medium tracking-[-0.04em] text-signal">
							{t.angka}
						</span>
						<span class="mt-1 text-sm leading-snug text-muted">{t.ket}</span>
						<span class="mt-5 flex h-10 items-end gap-[3px]" aria-hidden="true">
							{#each t.bar as h, k (k)}
								<span
									class="flex-1 rounded-t-[3px] bg-signal/55 group-hover:bg-signal/80"
									style="height:{Math.max(8, h * 100)}%"
								></span>
							{/each}
						</span>
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</li>
			{/each}
		</ul>

		{#if sorotan.length > 0}
			<h3 {@attach muncul()} class="mt-14 text-2xl font-extrabold tracking-[-0.03em]">
				Sorotan dari data
			</h3>
			<ul
				{@attach muncul({ urut: true, jenis: 'zoom', jeda: 90 })}
				class="mt-5 grid gap-4 md:grid-cols-3"
			>
				{#each sorotan as r (r.teks)}
					<li>
						<a
							href={resolve('/topik/[topik]', { topik: r.topik })}
							class="block h-full rounded-panel border border-line p-5 transition-colors hover:border-signal"
						>
							<span class="num text-4xl font-medium tracking-[-0.05em]">{r.angka}</span>
							<span class="mt-3 block text-sm leading-snug text-muted">{r.teks}</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<!-- 3 · Kepadatan: angka besar + peta dalam kartu -->
<section id="kepadatan" class="py-16 lg:py-24" aria-labelledby="h-padat">
	<div class="mx-auto max-w-[1200px] px-6" {@attach terlihat(() => (puzzleTerlihat = true))}>
		<h2
			id="h-padat"
			class="text-[clamp(30px,4.4vw,56px)] leading-[0.98] font-extrabold tracking-[-0.04em]"
		>
			Seberapa padat tempat tinggalmu?
		</h2>
		<p class="mt-3 text-lg text-muted">Pilih kecamatan di peta untuk melihat angkanya.</p>

		<div class="mt-12 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
			<div>
				<p class="flex flex-wrap items-center gap-3">
					<span class="text-xl font-extrabold tracking-[-0.02em]">Kecamatan {aktif.nama}</span>
					<span
						class="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm font-semibold"
					>
						<span
							class="size-2 rounded-full"
							style="background:{aktif.nama === selected ? 'var(--t-signal)' : 'var(--t-cobalt)'}"
						></span>
						{aktif.rank === 1 ? 'Terpadat dari 18 kecamatan' : `Peringkat ${aktif.rank} dari 18`}
					</span>
				</p>
				<p
					class="num mt-4 text-[clamp(88px,13vw,176px)] leading-[0.9] font-medium tracking-[-0.07em] text-signal"
					aria-live="polite"
				>
					{fmt(tampil)}
				</p>
				<p class="mt-3 text-xl font-semibold">jiwa tinggal di setiap kilometer persegi</p>
				<p class="mt-2 max-w-md text-base leading-snug text-muted">
					{#if banding >= 1}
						Itu {kali} kali kepadatan rata-rata kabupaten, yaitu {fmt(kepadatanKabupaten)} jiwa per km².
					{:else}
						Itu {fmt(banding * 100, 0)}% dari kepadatan rata-rata kabupaten, yaitu {fmt(
							kepadatanKabupaten
						)} jiwa per km².
					{/if}
				</p>
				<a
					href={resolve('/kecamatan/[slug]', { slug: aktif.slug })}
					class="mt-8 inline-flex items-center gap-2 rounded-card bg-ink px-5 py-3 text-sm font-bold text-paper hover:opacity-85"
				>
					Buka halaman Kecamatan {aktif.nama}
					<IconArrow class="size-4" />
				</a>
			</div>

			<div class="relative overflow-hidden rounded-panel border border-line bg-surface p-5 sm:p-8">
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
	</div>
</section>
<!-- 2 · Kependudukan: bar isometrik + kartu anotasi -->
<section id="kependudukan">
	<div class="mx-auto max-w-[1200px] px-6 py-16">
		<h2 class="text-[clamp(36px,8vw,104px)] leading-[0.9] font-extrabold tracking-[-0.04em]">
			<span
				{@attach muncul({ jenis: 'sapu' })}
				class="inline-block rounded-card bg-signal px-4 py-1 text-on-signal"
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
					class="rounded-panel border-2 border-ink bg-surface p-6"
				>
					<p class="inline-block rounded-tile bg-surface px-2 py-0.5 text-sm text-muted">
						Kepadatan
					</p>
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
						class="kicker mt-6 flex w-full items-center justify-center gap-2 rounded-card bg-ink px-4 py-3 text-paper hover:opacity-90"
						aria-pressed={tabel}
						onclick={() => (tabel = !tabel)}
					>
						{#if tabel}<IconChart class="size-4" /> Lihat grafik{:else}<IconTable class="size-4" /> Lihat
							tabel data{/if}
					</button>
					<a
						href={resolve('/kecamatan/[slug]', { slug: aktif.slug })}
						class="kicker mt-3 flex w-full items-center justify-center gap-2 rounded-card border-2 border-ink px-4 py-3 hover:bg-ink hover:text-paper"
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
					class="inline-block rounded-card bg-signal px-4 py-1 text-on-signal"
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
					<span class="block text-sm text-muted">Rentang tahun</span>
					<div class="mt-2">
						<Select
							bind:value={periodeVal}
							opsi={opsiPeriode}
							label="Rentang tahun"
							class="w-72 border-2 border-ink bg-paper px-4 py-3 text-lg font-semibold text-ink hover:bg-ink/5 data-[state=open]:bg-ink/5"
						/>
					</div>
				</div>
				<div
					role="group"
					aria-label="Ukuran perubahan"
					class="flex overflow-hidden rounded-card border-2 border-ink"
				>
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
						class="rounded-panel border-2 border-ink bg-surface p-6"
					>
						<p class="inline-block rounded-tile bg-surface px-2 py-0.5 text-sm text-muted">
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
							class="kicker mt-6 flex w-full items-center justify-center gap-2 rounded-card bg-ink px-4 py-3 text-paper hover:opacity-90"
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
		<p class="mt-6 text-base text-muted">
			Tiga kecamatan terpadat: {sebut(tigaTerpadat.nama)}. Dihitung dari data {TAHUN_DATA}.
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
				<span class="block text-sm opacity-80" id="label-kec">Ganti kecamatan</span>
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
				<h3 class="text-3xl font-extrabold tracking-[-0.03em]">Kecamatan {terpilih.nama}</h3>
				<a
					href={resolve('/kecamatan/[slug]', { slug: terpilih.slug })}
					class="kicker mt-3 inline-flex items-center gap-2 border-b-2 border-on-sun pb-0.5 hover:opacity-70"
				>
					Halaman lengkap + kartu bagikan <IconArrow class="size-4" />
				</a>
				<dl class="mt-6 grid grid-cols-2 border-t-2 border-on-sun">
					{#each [{ l: 'Kepadatan', v: fmt(terpilih.kepadatan), s: `jiwa/km², peringkat ${terpilih.rank} dari 18` }, { l: `Penduduk ${TAHUN_DATA}`, v: fmt(terpilih.penduduk), s: `${fmt((terpilih.penduduk / totalPenduduk) * 100, 1)}% kabupaten` }, { l: 'Luas wilayah', v: fmt(terpilih.luas, 1), s: `km², ${fmt((terpilih.luas / totalLuas) * 100, 1)}% luas kabupaten` }, { l: 'Dibanding rata-rata', v: `${fmt(terpilih.kepadatan / kepadatanKabupaten, 1)}×`, s: `dari kepadatan kabupaten, ${fmt(kepadatanKabupaten)} jiwa/km²` }] as c, i (c.l)}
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
				<p class="mb-3 text-sm opacity-80">
					Sebaran penduduk: luas setiap ubin sebanding dengan jumlah penduduk.
				</p>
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
