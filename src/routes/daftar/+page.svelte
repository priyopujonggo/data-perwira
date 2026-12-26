<script lang="ts">
	import { resolve } from '$app/paths';
	import TombolOauth from '#lib/components/TombolOauth.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const kelasInput =
		'border border-line bg-surface px-3 py-2.5 font-normal focus:border-ink focus:outline-none';
</script>

<svelte:head>
	<title>Daftar · Data Purbalingga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto grid min-h-svh max-w-md content-center px-6 pt-28 pb-16">
	<p class="kicker text-muted">Akun</p>
	<h1 class="mt-2 text-4xl font-bold tracking-tight">Daftar</h1>

	{#if form?.pesan}
		<p role="alert" class="mt-6 border border-iris bg-iris/10 px-4 py-3 text-sm">{form.pesan}</p>
	{/if}

	<div class="mt-8">
		<TombolOauth penyedia={data.penyedia} />
	</div>
	{#if data.penyedia.length}
		<p class="kicker my-6 flex items-center gap-3 text-muted">
			<span class="h-px flex-1 bg-line"></span>atau dengan email<span class="h-px flex-1 bg-line"
			></span>
		</p>
	{/if}

	<form method="POST" class={['grid gap-4', !data.penyedia.length && 'mt-8']}>
		<label class="grid gap-1.5 text-sm font-semibold">
			Nama
			<input
				name="nama"
				required
				minlength="2"
				maxlength="80"
				autocomplete="name"
				value={form?.nama ?? ''}
				class={kelasInput}
			/>
		</label>
		<label class="grid gap-1.5 text-sm font-semibold">
			Email
			<input
				name="email"
				type="email"
				required
				autocomplete="email"
				value={form?.email ?? ''}
				class={kelasInput}
			/>
		</label>
		<label class="grid gap-1.5 text-sm font-semibold">
			Sandi <span class="kicker font-normal text-muted">minimal 10 karakter</span>
			<input
				name="sandi"
				type="password"
				required
				minlength="10"
				maxlength="128"
				autocomplete="new-password"
				class={kelasInput}
			/>
		</label>
		<label class="grid gap-1.5 text-sm font-semibold">
			Ulangi sandi
			<input
				name="ulangi"
				type="password"
				required
				minlength="10"
				maxlength="128"
				autocomplete="new-password"
				class={kelasInput}
			/>
		</label>
		<button class="bg-signal px-4 py-3 font-bold text-on-signal hover:brightness-110">
			Buat akun
		</button>
	</form>
	<p class="mt-4 text-xs text-muted">
		Email belum diverifikasi lewat pesan. Akun yang dibuat dengan sandi tidak mendapat hak admin.
	</p>

	<p class="mt-6 text-sm text-muted">
		Sudah punya akun?
		<a href={resolve('/masuk')} class="font-semibold text-ink underline underline-offset-4">
			Masuk
		</a>
	</p>
</main>
