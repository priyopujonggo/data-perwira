<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const kelasInput =
		'border border-line bg-surface px-3 py-2.5 font-normal focus:border-ink focus:outline-none';
</script>

<svelte:head>
	<title>Lapor data keliru · Data Purbalingga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto grid min-h-svh max-w-xl content-center px-6 pt-28 pb-16">
	<p class="kicker text-muted">Partisipasi warga</p>
	<h1 class="mt-2 text-4xl font-bold tracking-tight">Lapor data keliru</h1>

	{#if form && 'terkirim' in form}
		<p role="status" class="mt-8 border border-signal bg-signal/10 px-4 py-4">
			Terima kasih, laporan Anda sudah masuk dan akan diperiksa admin.
		</p>
		<a
			href={resolve('/')}
			class="mt-6 inline-block font-semibold text-ink underline underline-offset-4"
		>
			Kembali ke beranda
		</a>
	{:else}
		<p class="mt-3 text-muted">
			Angka tampak janggal atau tidak cocok dengan sumber? Tulis di sini. Isian pertama opsional.
		</p>

		{#if form && 'galat' in form}
			<p role="alert" class="mt-6 border border-iris bg-iris/10 px-4 py-3 text-sm">{form.galat}</p>
		{/if}

		<form method="POST" class="mt-6 grid gap-4">
			<div class="grid gap-4 sm:grid-cols-3">
				<label class="grid gap-1.5 text-sm font-semibold">
					Data
					<input
						name="indikator"
						maxlength="80"
						placeholder="mis. penduduk"
						value={form?.indikator ?? data.awal.indikator}
						class={kelasInput}
					/>
				</label>
				<label class="grid gap-1.5 text-sm font-semibold">
					Wilayah
					<input
						name="wilayah"
						maxlength="80"
						placeholder="mis. Kec. Kalimanah"
						value={form?.wilayah ?? data.awal.wilayah}
						class={kelasInput}
					/>
				</label>
				<label class="grid gap-1.5 text-sm font-semibold">
					Tahun
					<input
						name="tahun"
						inputmode="numeric"
						maxlength="4"
						placeholder="2022"
						value={form?.tahun ?? data.awal.tahun}
						class={kelasInput}
					/>
				</label>
			</div>
			<label class="grid gap-1.5 text-sm font-semibold">
				Apa yang keliru?
				<textarea name="pesan" required minlength="10" maxlength="1000" rows="6" class={kelasInput}
					>{form?.pesan ?? ''}</textarea
				>
			</label>
			<button class="bg-signal px-4 py-3 font-bold text-on-signal hover:brightness-110">
				Kirim laporan
			</button>
		</form>
	{/if}
</main>
