<script lang="ts">
	import { resolve } from '$app/paths';
	import { muncul } from '#lib/actions/muncul';
	import { semuaIndikator, tahunIndikator, type Indikator } from '#lib/data/indikator';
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
	const tautan = 'underline underline-offset-4 hover:text-signal';

	// Indikator turunan dihitung di situs ini; sisanya disalin dari sumber
	const turunan = semuaIndikator.filter((i) => i.meta.kode.startsWith('rasio_'));
	const dariSumber = semuaIndikator.filter((i) => !i.meta.kode.startsWith('rasio_'));

	const rentang = (i: Indikator) => {
		const t = tahunIndikator(i);
		const berurutan = t.every((x, k) => k === 0 || x === t[k - 1] + 1);
		return t.length > 2 && berurutan ? `${t[0]} sampai ${t[t.length - 1]}` : t.join(', ');
	};
	const sumberIndikator = (i: Indikator) => [...new Set(Object.values(i.sumber))].join('; ');

	const dibuang = [
		{
			judul: 'Pendidikan',
			isi: 'Guru SMP dan MTs 2018 (1.061, sedangkan 2019 sudah 2.554). Murid SMA, SMK, dan MA 2018 dan 2019 (keduanya 18.428, angka yang sama persis dan hanya separuh dari 2021), serta 2020 yang tabelnya tidak lengkap. Guru SMA, SMK, dan MA 2018 (572, sedangkan tahun lengkap berikutnya 2.028) dan 2019 yang tidak lengkap. Guru TK dan RA 2018 (898, sedangkan 2019 sudah 1.364). Angka-angka itu tidak sebanding dengan tahun sesudahnya, jadi tidak dipakai sebagai tren.'
		},
		{
			judul: 'Peternakan',
			isi: 'Populasi kambing 2016 (375.471) dan 2017 (194.747) tidak sebanding dengan tahun-tahun sesudahnya, dan angka 2019 sama persis dengan 2018. Sapi perah tidak ditampilkan karena populasinya hanya puluhan sampai ratusan ekor dan datanya jarang setelah 2023.'
		},
		{
			judul: 'Tanaman pangan',
			isi: 'Luas panen jagung 2018 dan 2022 dilewati karena dari sumbernya tidak bisa dibedakan antara "tidak ada panen" dan "tidak dilaporkan".'
		},
		{
			judul: 'Industri',
			isi: 'Jumlah perusahaan industri 2015 dan 2016 (80 dan 96, sedangkan 2017 sudah 163) tidak dimuat. Penyebab lonjakannya tidak diketahui.'
		},
		{
			judul: 'Penggunaan lahan',
			isi: 'Hanya 2021 yang dimuat. Tabel 2018 sampai 2020 di sumbernya memuat kesalahan input yang jelas, misalnya angka bergeser satu digit atau sama persis di dua kecamatan. Data ini berasal dari Kantor Pertanahan, bukan pengukuran luas administratif BPS.'
		},
		{
			judul: 'Demografi',
			isi: 'Hanya tahun yang lengkap untuk 18 kecamatan yang dimuat: kematian 2020 dan 2022 sampai 2024, kelahiran 2023 dan 2024. Jumlah kelahiran 2021 dan 2022 di BPS dihitung dari akta kelahiran yang diterbitkan Dinas Dukcapil, sehingga tidak sebanding dengan tahun lain. Karena itu situs ini tidak menghitung pertumbuhan alami (kelahiran dikurangi kematian).'
		},
		{
			judul: 'Tenaga kesehatan',
			isi: 'Tenaga kefarmasian tidak ditampilkan. Totalnya melonjak dari 173 (2021) ke 390 (2023), dan dari sumbernya tidak bisa dipastikan apakah itu perubahan nyata atau perubahan cara pencatatan.'
		}
	];
</script>

<svelte:head>
	<title>Tentang data | Data Purbalingga</title>
	<meta
		name="description"
		content="Proyek independen di luar pemerintah daerah. Dari mana angka di situs ini berasal, mana yang disalin dan mana yang dihitung, tahun yang sengaja tidak dipakai, dan batasannya."
	/>
</svelte:head>

<main class="mx-auto max-w-[900px] px-6 pt-28 pb-20">
	<p class="text-sm text-muted">Transparansi</p>
	<h1 class="mt-2 text-[clamp(40px,7vw,80px)] leading-[0.95] font-extrabold tracking-[-0.04em]">
		Tentang data
	</h1>
	<p class="mt-5 max-w-xl text-lg leading-snug text-muted">
		Setiap angka di situs ini punya sumber. Halaman ini menjelaskan siapa yang membuatnya, dari mana
		angkanya datang, mana yang disalin dan mana yang dihitung sendiri, serta apa yang sengaja tidak
		ditampilkan.
	</p>

	<section class="mt-14" aria-labelledby="h-proyek">
		<h2 id="h-proyek" class={h2}>Proyek independen</h2>
		<div class="mt-3 space-y-3 leading-relaxed">
			<p>
				Data Perwira dibuat oleh Priyo Pujonggo sebagai proyek mandiri. Situs ini bukan situs resmi
				Pemerintah Kabupaten Purbalingga dan tidak mewakili BPS maupun instansi mana pun.
			</p>
			<p>
				Tujuannya sederhana: data publik yang sudah ada dibuat lebih mudah dijelajahi, dengan
				perbandingan antarkecamatan, peta, dan penjelasan dalam bahasa sehari-hari. Untuk data dan
				dokumen resmi, rujuk
				<a
					href="https://data.purbalinggakab.go.id/"
					target="_blank"
					rel="noopener noreferrer"
					class={tautan}
				>
					portal Satu Data Kabupaten Purbalingga
				</a>
				dan situs BPS Kabupaten Purbalingga.
			</p>
		</div>
	</section>

	<section class="mt-14" aria-labelledby="h-sumber">
		<h2 id="h-sumber" class={h2}>Sumber jumlah penduduk</h2>
		<p class="mt-2 text-muted">
			Jumlah penduduk 18 kecamatan, diambil dari BPS lewat WebAPI-nya. Batas wilayah untuk peta dan
			luas berasal dari BIG.
		</p>
		<div class="mt-4 overflow-x-auto" {@attach muncul()}>
			<table class="w-full min-w-[32rem] text-sm">
				<thead class="text-muted">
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

	<section class="mt-14" aria-labelledby="h-beda">
		<h2 id="h-beda" class={h2}>Angka sumber dan angka turunan</h2>
		<div class="mt-3 space-y-3 leading-relaxed">
			<p>
				<b>Angka sumber</b> disalin dari BPS tanpa diubah. Hanya ada dua penyesuaian: angka kabupaten
				adalah jumlah dari 18 kecamatan, dan beberapa indikator menjumlahkan kategori yang dipisah di
				sumbernya (misalnya sekolah negeri dan swasta, atau SD dan MI) menjadi satu angka.
			</p>
			<p>
				<b>Angka turunan</b> dihitung di situs ini dari dua angka sumber, misalnya murid per guru, murid
				per sekolah, atau tenaga kerja per perusahaan industri. Kepadatan penduduk juga termasuk turunan.
				Angka turunan hanya muncul untuk tahun yang kedua angka asalnya tersedia, kecamatan yang pembaginya
				nol tidak ditampilkan, dan keterangan sumbernya selalu diawali "Dihitung dari". BPS tidak menerbitkan
				angka ini, jadi tidak bisa dicocokkan langsung dengan tabel BPS.
			</p>
		</div>
	</section>

	{#if dariSumber.length}
		<section class="mt-14" aria-labelledby="h-indikator">
			<h2 id="h-indikator" class={h2}>Indikator dari sumber</h2>
			<ul class="mt-4 grid gap-3" {@attach muncul({ urut: true })}>
				{#each dariSumber as i (i.meta.kode)}
					<li class="rounded-card border border-line p-4">
						<p class="font-semibold">{i.meta.nama}</p>
						<p class="mt-1 text-sm text-muted">
							Satuan {i.meta.satuan}. Tahun {rentang(i)}.
						</p>
						<p class="mt-2 text-sm">{sumberIndikator(i)}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if turunan.length}
		<section class="mt-14" aria-labelledby="h-turunan">
			<h2 id="h-turunan" class={h2}>Indikator yang dihitung di situs ini</h2>
			<ul class="mt-4 grid gap-3" {@attach muncul({ urut: true })}>
				{#each turunan as i (i.meta.kode)}
					<li class="rounded-card border border-line p-4">
						<p class="font-semibold">{i.meta.nama}</p>
						<p class="mt-1 text-sm text-muted">
							Satuan {i.meta.satuan}. Tahun {rentang(i)}.
						</p>
						<p class="mt-2 text-sm">{sumberIndikator(i)}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="mt-14" aria-labelledby="h-dibuang">
		<h2 id="h-dibuang" class={h2}>Tahun yang sengaja tidak dipakai</h2>
		<p class="mt-3 leading-relaxed">
			Sebagian tabel BPS memuat angka yang tidak sebanding antartahun: tabel yang tidak lengkap,
			angka yang menyalin tahun lain, atau lonjakan tanpa penjelasan. Daripada ditampilkan sebagai
			tren yang menyesatkan, tahun-tahun itu dilewati. Berikut daftarnya beserta alasannya.
		</p>
		<ul class="mt-4 space-y-4 leading-relaxed" {@attach muncul({ urut: true })}>
			{#each dibuang as d (d.judul)}
				<li>
					<b>{d.judul}.</b>
					{d.isi}
				</li>
			{/each}
		</ul>
	</section>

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
				<b>Jumlah mutlak, bukan per kapita.</b> Grafik seperti jumlah murid menunjukkan banyaknya, bukan
				rasio terhadap penduduk. Kecamatan berpenduduk besar wajar punya angka besar.
			</li>
			<li>
				<b>Rasio dengan pembagi kecil.</b> Rata-rata per perusahaan atau per sekolah mudah terdorong satu
				unit besar, jadi kecamatan dengan sedikit unit bisa terlihat ekstrem tanpa berarti apa-apa.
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
		<h2 id="h-batas" class={h2}>Batasan lain</h2>
		<ul class="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
			<li>
				Data berhenti di tahun yang tertera pada tiap indikator; situs tidak menampilkan data
				harian.
			</li>
			<li>
				Data tenaga kesehatan (dokter, perawat, bidan, ahli gizi) memuat tahun 2018, 2021, dan 2023.
				Angkanya mengikuti tempat tugas, bukan tempat tinggal penduduk atau pasien yang dilayani,
				dan sangat terkonsentrasi: pada 2023, tiga kecamatan (Purbalingga, Kalimanah, Padamara)
				memuat 67% dokter se-kabupaten. Karena itu angka tidak dibagi jumlah penduduk per kecamatan.
			</li>
			<li>
				Koperasi: jumlahnya melonjak pada 2025 (total 280 menjadi 546, aktif 170 menjadi 437). Ada
				kemungkinan ini karena pembentukan koperasi baru secara massal, tetapi sumbernya tidak
				menjelaskan, jadi bandingkan 2025 dengan tahun sebelumnya dengan hati-hati.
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

	<section
		class="mt-14 rounded-panel border-2 border-ink bg-surface p-6"
		{@attach muncul({ jenis: 'zoom' })}
	>
		<h2 class={h2}>Menemukan angka yang janggal?</h2>
		<p class="mt-2 text-muted">Laporkan, dan admin akan memeriksanya terhadap sumber.</p>
		<a
			href={resolve('/lapor')}
			class="mt-4 inline-block rounded-card bg-ink px-5 py-3 text-sm font-bold text-paper hover:opacity-90"
		>
			Lapor data keliru
		</a>
	</section>
</main>
