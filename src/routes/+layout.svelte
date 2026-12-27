<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import { SUMBER } from '#lib/data/kecamatan';
	import { namaTopik, topikList } from '#lib/data/indikator';
	import Navbar from '#lib/components/Navbar.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import CariCepat from '#lib/components/CariCepat.svelte';
	import Latar from '#lib/components/Latar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let cari = $state(false);
	const polos = $derived(page.route.id?.startsWith('/kartu/') ?? false);

	const linkFooter = 'text-muted hover:text-ink hover:underline underline-offset-4';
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
	<footer class="mt-16 border-t border-line bg-surface">
		<div class="mx-auto max-w-[1200px] px-6 pt-12 pb-8">
			<div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
				<div>
					<a
						href="{resolve('/')}#beranda"
						class="flex items-center gap-2 text-lg font-extrabold tracking-tight"
					>
						<Logo />
						Data Perwira
					</a>
					<p class="mt-3 max-w-xs text-sm leading-relaxed text-muted">
						Data terbuka Kabupaten Purbalingga yang bisa dijelajahi per kecamatan, dengan peta dan
						bagan yang mudah dibaca.
					</p>
					<p class="mt-3 max-w-xs text-sm leading-relaxed text-muted">
						Proyek independen, bukan situs resmi pemerintah daerah.
					</p>
				</div>

				<nav aria-label="Topik data">
					<h2 class="text-sm font-bold">Topik</h2>
					<ul class="mt-4 space-y-2.5 text-sm">
						<li><a href="{resolve('/')}#kependudukan" class={linkFooter}>Kependudukan</a></li>
						<li><a href="{resolve('/')}#wilayah" class={linkFooter}>Wilayah</a></li>
						{#each topikList as t (t)}
							<li>
								<a href={resolve('/topik/[topik]', { topik: t })} class={linkFooter}>
									{namaTopik(t)}
								</a>
							</li>
						{/each}
					</ul>
				</nav>

				<nav aria-label="Tentang data">
					<h2 class="text-sm font-bold">Data</h2>
					<ul class="mt-4 space-y-2.5 text-sm">
						<li><a href={resolve('/tentang')} class={linkFooter}>Tentang data dan sumbernya</a></li>
						<li><a href={resolve('/kartu')} class={linkFooter}>Kartu bagikan</a></li>
						<li>
							<a
								href="https://data.purbalinggakab.go.id/"
								target="_blank"
								rel="noopener noreferrer"
								class={linkFooter}
							>
								Portal Satu Data resmi
							</a>
						</li>
					</ul>
				</nav>

				<nav aria-label="Bantuan">
					<h2 class="text-sm font-bold">Bantuan</h2>
					<ul class="mt-4 space-y-2.5 text-sm">
						<li><a href={resolve('/lapor')} class={linkFooter}>Lapor data keliru</a></li>
					</ul>
				</nav>
			</div>

			<div
				class="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted lg:flex-row lg:justify-between lg:gap-8"
			>
				<p class="max-w-3xl leading-relaxed">Sumber data: {SUMBER}</p>
				<p class="shrink-0">© 2026 Priyo Pujonggo</p>
			</div>
		</div>
	</footer>
{/if}
