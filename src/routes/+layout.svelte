<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import { SUMBER } from '#lib/data/kecamatan';
	import Navbar from '#lib/components/Navbar.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import CariCepat from '#lib/components/CariCepat.svelte';
	import Latar from '#lib/components/Latar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let cari = $state(false);
	const polos = $derived(page.route.id?.startsWith('/kartu/') ?? false);
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/svg+xml" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<title>Data Purbalingga · Kepadatan penduduk per kecamatan</title>
	<meta
		name="description"
		content="Data terbuka Kabupaten Purbalingga yang bisa dijelajahi: peta interaktif kepadatan penduduk 18 kecamatan."
	/>
</svelte:head>

{#if !polos}
	<Latar />
	<Navbar bukaCari={() => (cari = true)} />
	<CariCepat bind:buka={cari} />
{/if}

{@render children()}

{#if !polos}
	<footer class="mt-8 bg-surface/80">
		<div class="mx-auto max-w-[1200px] px-6 py-10">
			<div class="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<a
						href="{resolve('/')}#beranda"
						class="flex items-center gap-2 text-lg font-extrabold tracking-tight"
					>
						<Logo />
						Data Perwira
					</a>
					<p class="mt-2 text-sm text-muted">Data terbuka untuk warga Purbalingga</p>
				</div>
				<nav class="flex flex-wrap gap-3 text-sm font-bold" aria-label="Tautan situs">
					<a
						href={resolve('/kartu')}
						class="rounded-full border-2 border-ink px-5 py-2.5 whitespace-nowrap hover:bg-ink hover:text-paper"
					>
						Kartu bagikan
					</a>
					<a
						href={resolve('/tentang')}
						class="rounded-full border-2 border-ink px-5 py-2.5 whitespace-nowrap hover:bg-ink hover:text-paper"
					>
						Tentang data
					</a>
					<a
						href={resolve('/lapor')}
						class="rounded-full bg-signal px-5 py-2.5 whitespace-nowrap text-on-signal hover:brightness-110"
					>
						Lapor data keliru
					</a>
				</nav>
			</div>
			<div class="mt-8 flex flex-col gap-3 text-sm text-muted lg:flex-row lg:justify-between">
				<p class="max-w-3xl leading-relaxed">Data: {SUMBER}</p>
				<p>© 2026 Priyo Pujonggo · All rights reserved.</p>
			</div>
		</div>
	</footer>
{/if}
