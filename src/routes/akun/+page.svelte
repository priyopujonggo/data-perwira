<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const p = $derived(data.pengguna);
</script>

<svelte:head>
	<title>Akun · Data Purbalingga</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto max-w-2xl px-6 pt-28 pb-20">
	<p class="kicker text-muted">Akun</p>
	<h1 class="mt-2 text-4xl font-bold tracking-tight">{p.nama}</h1>

	<dl class="mt-8 grid gap-4 border border-line bg-surface p-5 text-sm">
		<div>
			<dt class="kicker text-muted">Email</dt>
			<dd class="mt-1">
				{p.email}
				<span class="kicker ml-2 text-muted">
					{p.emailTerverifikasi ? 'terverifikasi' : 'belum diverifikasi'}
				</span>
			</dd>
		</div>
		<div>
			<dt class="kicker text-muted">Peran</dt>
			<dd class="mt-1 capitalize">{p.peran}</dd>
		</div>
		<div>
			<dt class="kicker text-muted">Terhubung</dt>
			<dd class="mt-1">{data.tertaut.length ? data.tertaut.join(', ') : 'Hanya sandi'}</dd>
		</div>
	</dl>

	<div class="mt-8 flex flex-wrap gap-3">
		{#if p.peran === 'admin'}
			<a
				href={resolve('/admin')}
				class="bg-signal px-4 py-3 font-bold text-on-signal hover:brightness-110"
			>
				Panel admin
			</a>
		{/if}
		<form method="POST" action="/keluar">
			<button class="border border-line px-4 py-3 font-semibold hover:border-ink">Keluar</button>
		</form>
		<form method="POST" action="?/keluarSemua">
			<button class="border border-line px-4 py-3 font-semibold hover:border-ink">
				Keluar dari semua perangkat
			</button>
		</form>
	</div>
</main>
