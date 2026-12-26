<script lang="ts">
	import { resolve } from '$app/paths';
	import { muncul } from '#lib/actions/muncul';
	import { semuaIndikator, tahunIndikator } from '#lib/data/indikator';
	import {
		fmt,
		jenisData,
		sumberTahun,
		tahunList,
		totalLuas,
		TAHUN_DATA
	} from '#lib/data/kecamatan';

	const jenis = { sensus: 'Hasil pencacahan', proyeksi: 'Proyeksi (perkiraan)', lain: 'Lainnya' };
	const th = 'py-2 text-left font-normal';
	const h2 = 'text-2xl font-bold tracking-tight';
</script>

<svelte:head>
	<title>Tentang data · Data Purbalingga</title>
	<meta
		name="description"
		content="Dari mana angka di situs ini berasal, cara menghitungnya, dan batasannya."
	/>
</svelte:head>

<main class="mx-auto max-w-[900px] px-6 pt-28 pb-20">
	<p class="kicker text-muted">Transparansi</p>
	<h1 class="mt-2 text-[clamp(40px,7vw,80px)] leading-[0.95] font-extrabold tracking-[-0.04em]">
		Tentang data
	</h1>
	<p class="mt-5 max-w-xl text-lg leading-snug text-muted">
		Setiap angka di situs ini punya sumber. Halaman ini menjelaskan dari mana angka itu datang,
		bagaimana dihitung, dan apa yang belum bisa dikatakannya.
	</p>

	<section class="mt-14" aria-labelledby="h-sumber">
		<h2 id="h-sumber" class={h2}>Sumber per tahun</h2>
		<p class="mt-2 text-muted">Jumlah penduduk 18 kecamatan.</p>
		<div class="mt-4 overflow-x-auto" {@attach muncul()}>
			<table class="w-full min-w-[32rem] text-sm">
				<thead class="kicker text-muted">
					<tr class="border-b border-line">
						<th class={th}>Tahun</th><th class={th}>Jenis</th><th class={th}>Sumber</th>
					</tr>
				</thead>
				<tbody>
					{#each tahunList as t (t)}
						<tr class="border-b border-line/60">
							<td class="num py-2">{t}</td>
							<td class="py-2">{jenis[jenisData(t)]}</td>
							<td class="py-2">{sumberTahun(t)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="mt-4 border-l-4 border-sun pl-3 text-sm leading-snug text-muted">
			Angka sensus dihitung langsung di lapangan. Angka proyeksi adalah perkiraan BPS berdasarkan
			asumsi pertumbuhan, jadi perubahan antara tahun sensus dan tahun proyeksi mengikuti asumsi
			itu, bukan pencacahan baru.
		</p>
	</section>

	{#if semuaIndikator.length}
		<section class="mt-14" aria-labelledby="h-indikator">
			<h2 id="h-indikator" class={h2}>Indikator lain</h2>
			<ul class="mt-4 grid gap-3" {@attach muncul({ urut: true })}>
				{#each semuaIndikator as i (i.meta.kode)}
					{const tahun = $derived(tahunIndikator(i))}
					<li class="border border-line p-4">
						<p class="font-semibold">{i.meta.nama}</p>
						<p class="kicker mt-1 text-muted">
							{i.meta.topik} · satuan: {i.meta.satuan} · tahun {tahun.join(', ')}
						</p>
						<p class="mt-2 text-sm">
							{[...new Set(Object.values(i.sumber))].join(' · ')}
						</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="mt-14" aria-labelledby="h-cara">
		<h2 id="h-cara" class={h2}>Cara menghitung dan membaca</h2>
		<ul class="mt-4 grid gap-4 leading-relaxed" {@attach muncul({ urut: true })}>
			<li>
				<b>Kepadatan</b> = jumlah penduduk dibagi luas wilayah, dalam jiwa per km². Angka tahun {TAHUN_DATA}
				memakai penduduk tahun itu.
			</li>
			<li>
				<b>Luas wilayah</b> dihitung dari geometri batas kecamatan (BIG), bukan diambil dari tabel
				luas resmi BPS. Totalnya {fmt(totalLuas, 1)} km². Total kabupaten mendekati angka BPS, tetapi
				per kecamatan batasnya bisa berbeda dari sumber lain (pada beberapa kecamatan selisihnya puluhan
				persen), sehingga kepadatan per kecamatan sebaiknya dibaca sebagai perkiraan.
			</li>
			<li>
				<b>Jumlah mutlak, bukan per kapita.</b> Grafik topik seperti jumlah murid menunjukkan banyaknya,
				bukan rasio terhadap penduduk. Kecamatan berpenduduk besar wajar punya angka besar.
			</li>
			<li>
				<b>Jumlah kabupaten</b> dihitung dengan menjumlahkan 18 kecamatan.
			</li>
		</ul>
	</section>

	<section class="mt-14" aria-labelledby="h-alur">
		<h2 id="h-alur" class={h2}>Dari mana ke layar</h2>
		<p class="mt-3 leading-relaxed">
			Angka diambil dari WebAPI BPS dengan skrip yang bisa dijalankan ulang, dicek (misalnya jumlah
			18 kecamatan harus sama dengan baris total kabupaten dari BPS), disimpan di basis data, lalu
			diekspor menjadi berkas statis yang membentuk halaman ini. Jadi halaman bisa diakses cepat dan
			angkanya tidak berubah diam-diam.
		</p>
	</section>

	<section class="mt-14" aria-labelledby="h-batas">
		<h2 id="h-batas" class={h2}>Batasan</h2>
		<ul class="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
			<li>
				Data berhenti di tahun yang tertera di tabel sumber; situs tidak menampilkan data harian.
			</li>
			<li>
				Data penggunaan lahan (sawah, perkampungan, hutan) hanya memuat tahun 2021. Tabel tahun
				2018–2020 di sumbernya memuat kesalahan input yang jelas, misalnya angka bergeser satu digit
				atau sama persis di dua kecamatan, jadi tidak ditampilkan sebagai tren. Data ini berasal
				dari Kantor Pertanahan, bukan pengukuran luas administratif BPS.
			</li>
			<li>
				Data demografi hanya memuat tahun yang lengkap untuk 18 kecamatan: kematian 2020 dan
				2022–2024, kelahiran 2023–2024. Tahun lain dilewati karena ada kecamatan yang selnya kosong
				di sumber. Jumlah kelahiran 2021–2022 di BPS dihitung dari akta kelahiran yang diterbitkan
				Dinas Dukcapil, sehingga tidak sebanding dengan tahun lain. Karena itu situs ini tidak
				menghitung pertumbuhan alami (kelahiran dikurangi kematian).
			</li>
			<li>
				Data tenaga kesehatan (dokter, perawat, bidan, ahli gizi) memuat tahun 2018, 2021, dan 2023.
				Angkanya mengikuti tempat tugas, bukan tempat tinggal penduduk atau pasien yang dilayani,
				dan sangat terkonsentrasi: pada 2023, tiga kecamatan (Purbalingga, Kalimanah, Padamara)
				memuat 67% dokter se-kabupaten. Karena itu angka tidak dibagi jumlah penduduk per kecamatan.
				Tenaga kefarmasian tidak ditampilkan: totalnya melonjak dari 173 (2021) ke 390 (2023) di
				banyak kecamatan sekaligus, dan dari sumbernya tidak bisa dipastikan apakah itu perubahan
				nyata atau perubahan cara pencatatan.
			</li>
			<li>
				Peta adalah penyederhanaan batas wilayah untuk tampilan, bukan untuk penentuan batas resmi.
			</li>
			<li>
				Saat mengutip, sebut BPS sebagai sumber angka. Syarat penggunaan data mengikuti ketentuan
				BPS.
			</li>
		</ul>
	</section>

	<section class="mt-14 border-2 border-ink bg-surface p-6" {@attach muncul({ jenis: 'zoom' })}>
		<h2 class={h2}>Menemukan angka yang janggal?</h2>
		<p class="mt-2 text-muted">Laporkan, dan admin akan memeriksanya terhadap sumber.</p>
		<a
			href={resolve('/lapor')}
			class="kicker mt-4 inline-block bg-ink px-4 py-3 text-paper hover:opacity-90"
		>
			Lapor data keliru
		</a>
	</section>
</main>
