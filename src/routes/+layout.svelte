<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import { SUMBER } from '#lib/data/kecamatan';
	import Navbar from '#lib/components/Navbar.svelte';
	import Latar from '#lib/components/Latar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const polos = $derived(page.route.id?.startsWith('/kartu/') ?? false);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Data Purbalingga · Kepadatan penduduk per kecamatan</title>
	<meta
		name="description"
		content="Data terbuka Kabupaten Purbalingga yang bisa dijelajahi: peta interaktif kepadatan penduduk 18 kecamatan."
	/>
</svelte:head>

{#if !polos}
	<Latar />
	<Navbar />
{/if}

{@render children()}

{#if !polos}
	<footer class="border-t border-line">
		<div
			class="kicker mx-auto flex max-w-[1200px] flex-col gap-4 px-6 py-8 text-muted lg:flex-row lg:items-center lg:justify-between"
		>
			<p>
				{#each `Data: ${SUMBER}`.split(' · ') as bagian (bagian)}
					<span class="block leading-relaxed sm:inline sm:not-first:before:content-['_·_']">
						{bagian}
					</span>
				{/each}
			</p>
			<div
				class="flex flex-col items-start gap-4 border-t border-line pt-4 sm:flex-row sm:items-center lg:border-0 lg:pt-0"
			>
				<a
					href={resolve('/kartu')}
					class="border border-line px-3 py-2 whitespace-nowrap hover:text-ink"
				>
					Kartu bagikan
				</a>
				<p class="leading-relaxed">Data terbuka untuk warga Purbalingga</p>
			</div>
		</div>
	</footer>
{/if}
