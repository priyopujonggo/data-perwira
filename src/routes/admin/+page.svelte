<script lang="ts">
	import { resolve } from '$app/paths';
	import { fmt } from '#lib/data/kecamatan';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tgl = (iso: string | null) =>
		iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
	const th = 'py-2 text-left font-normal';
</script>

<svelte:head>
	<title>Admin · Data Purbalingga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto max-w-[1200px] px-6 pt-28 pb-20">
	<p class="kicker text-muted">Panel admin</p>
	<h1 class="mt-2 text-4xl font-bold tracking-tight">Halo, {data.admin.nama}</h1>

	<a
		href={resolve('/admin/laporan')}
		class="mt-6 inline-flex items-center gap-2 border border-line px-4 py-2 text-sm font-bold hover:border-ink"
	>
		Laporan data keliru{data.laporanBaru ? ` (${data.laporanBaru} baru)` : ''}
	</a>

	<dl class="mt-8 grid grid-cols-3 border-y border-line">
		{#each [{ v: data.ringkas.pengguna, l: 'Pengguna' }, { v: data.ringkas.admin, l: 'Admin' }, { v: data.ringkas.sesiAktif, l: 'Sesi aktif' }] as s, i (s.l)}
			<div class="py-5 {i > 0 ? 'border-l border-line pl-4 sm:pl-8' : ''}">
				<dd class="num text-4xl leading-none font-medium">{fmt(s.v)}</dd>
				<dt class="kicker mt-2 text-muted">{s.l}</dt>
			</div>
		{/each}
	</dl>

	<section class="mt-12" aria-labelledby="h-indikator">
		<h2 id="h-indikator" class="text-2xl font-bold tracking-tight">Indikator</h2>
		<div class="mt-4 overflow-x-auto">
			<table class="num w-full min-w-[40rem] text-sm">
				<thead class="kicker text-muted">
					<tr class="border-b border-line">
						<th class={th}>Kode</th><th class={th}>Nama</th><th class={th}>Topik</th>
						<th class={th}>Tahun</th><th class="{th} text-right">Baris</th>
					</tr>
				</thead>
				<tbody>
					{#each data.indikator as i (i.kode)}
						<tr class="border-b border-line/60">
							<td class="py-2">{i.kode}</td>
							<td class="py-2 font-sans font-semibold">{i.nama}</td>
							<td class="py-2 font-sans">{i.topik}</td>
							<td class="py-2">{i.dari === i.sampai ? i.dari : `${i.dari}–${i.sampai}`}</td>
							<td class="py-2 text-right">{fmt(i.barisNilai)}</td>
						</tr>
					{:else}
						<tr><td colspan="5" class="py-6 text-muted">Belum ada indikator di database.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="h-log">
		<h2 id="h-log" class="text-2xl font-bold tracking-tight">Impor terakhir</h2>
		<div class="mt-4 overflow-x-auto">
			<table class="num w-full min-w-[40rem] text-sm">
				<thead class="kicker text-muted">
					<tr class="border-b border-line">
						<th class={th}>Waktu</th><th class={th}>Indikator</th><th class={th}>Tahun</th>
						<th class="{th} text-right">Baru</th><th class="{th} text-right">Berubah</th>
						<th class="{th} text-right">Tetap</th>
					</tr>
				</thead>
				<tbody>
					{#each data.log as l (l.id)}
						<tr class="border-b border-line/60">
							<td class="py-2 font-sans">{tgl(l.waktu)}</td>
							<td class="py-2">{l.indikator}</td>
							<td class="py-2">{l.tahun}</td>
							<td class="py-2 text-right">{l.baru}</td>
							<td class="py-2 text-right">{l.berubah}</td>
							<td class="py-2 text-right">{l.tetap}</td>
						</tr>
					{:else}
						<tr><td colspan="6" class="py-6 text-muted">Belum ada impor tercatat.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="h-pengguna">
		<h2 id="h-pengguna" class="text-2xl font-bold tracking-tight">Pengguna</h2>
		<div class="mt-4 overflow-x-auto">
			<table class="w-full min-w-[40rem] text-sm">
				<thead class="kicker text-muted">
					<tr class="border-b border-line">
						<th class={th}>Nama</th><th class={th}>Email</th><th class={th}>Peran</th>
						<th class={th}>Masuk via</th><th class={th}>Daftar</th><th class={th}>
							Terakhir masuk
						</th>
					</tr>
				</thead>
				<tbody>
					{#each data.orang as o (o.id)}
						<tr class="border-b border-line/60">
							<td class="py-2 font-semibold">{o.nama}</td>
							<td class="py-2">{o.email}{o.terverifikasi ? '' : ' (belum verifikasi)'}</td>
							<td class="py-2">{o.peran}</td>
							<td class="py-2">{o.metode}</td>
							<td class="py-2">{tgl(o.dibuat)}</td>
							<td class="py-2">{tgl(o.terakhirMasuk)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</main>
