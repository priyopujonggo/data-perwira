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
	<footer class="border-t border-line">
		<div class="mx-auto max-w-[1200px] px-6 py-8 text-muted">
			<div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
				<a
					href="{resolve('/')}#beranda"
					class="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink"
				>
					<Logo />
					Data Perwira
				</a>
				<div class="kicker flex flex-col items-start gap-4 sm:flex-row sm:items-center">
					<a
						href={resolve('/kartu')}
						class="border border-line px-3 py-2 whitespace-nowrap hover:text-ink"
					>
						Kartu bagikan
					</a>
					<a
						href={resolve('/tentang')}
						class="border border-line px-3 py-2 whitespace-nowrap hover:text-ink"
					>
						Tentang data
					</a>
					<a
						href={resolve('/lapor')}
						class="border border-line px-3 py-2 whitespace-nowrap hover:text-ink"
					>
						Lapor data keliru
					</a>
					<p class="leading-relaxed">Data terbuka untuk warga Purbalingga</p>
				</div>
			</div>
			<div
				class="mt-6 flex flex-col gap-4 border-t border-line pt-5 lg:flex-row lg:items-center lg:justify-between"
			>
				<p class="kicker">
					{#each `Data: ${SUMBER}`.split(' · ') as bagian (bagian)}
						<span class="block leading-relaxed sm:inline sm:not-first:before:content-['_·_']">
							{bagian}
						</span>
					{/each}
				</p>
				<p class="text-sm">© 2026 Priyo Pujonggo · All rights reserved.</p>
			</div>
		</div>
	</footer>
{/if}
