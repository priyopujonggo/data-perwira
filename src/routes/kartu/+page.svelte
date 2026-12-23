<script lang="ts">
	import { resolve } from '$app/paths';
	import IconShare from '~icons/material-symbols/share-rounded';
	import { kecamatan, fmt, tahunList, TAHUN_DATA } from '#lib/data/kecamatan';

	const bisaTumbuh = tahunList.length > 1;
	const urut = [...kecamatan].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
</script>

<svelte:head>
	<title>Kartu bagikan · Data Purbalingga</title>
	<meta
		name="description"
		content="Kartu data per kecamatan berukuran 4:5, siap diunggah ke media sosial."
	/>
</svelte:head>

<main class="mx-auto max-w-[1200px] px-6 pt-28 pb-20">
	<p class="kicker text-muted">Kartu bagikan</p>
	<h1 class="mt-2 text-4xl font-bold tracking-tight md:text-5xl">Satu kecamatan, satu kartu</h1>
	<p class="mt-4 max-w-2xl text-muted">
		Setiap kartu berukuran 1080×1350 (rasio 4:5) dan bisa langsung di-screenshot atau diekspor ke
		PNG. Kartu kepadatan memakai data {TAHUN_DATA}{bisaTumbuh
			? '; kartu pertumbuhan membandingkan seluruh tahun yang tersedia'
			: ''}.
	</p>

	<ul class="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
		{#each urut as k (k.kode)}
			<li class="flex flex-col gap-3 border border-line bg-surface p-4">
				<div>
					<h2 class="text-lg font-semibold">Kec. {k.nama}</h2>
					<p class="kicker text-muted">
						{fmt(k.kepadatan)} jiwa/km² · peringkat {k.rank} dari {kecamatan.length}
					</p>
				</div>
				<div class="mt-auto flex flex-wrap gap-2 text-sm">
					<a
						href={resolve('/kartu/[slug]', { slug: k.slug })}
						class="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 hover:border-signal hover:text-signal"
					>
						<IconShare class="size-4" /> Kepadatan
					</a>
					{#if bisaTumbuh}
						<a
							href={resolve('/kartu/tumbuh/[slug]', { slug: k.slug })}
							class="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 hover:border-signal hover:text-signal"
						>
							<IconShare class="size-4" /> Pertumbuhan
						</a>
					{/if}
					<a
						href={resolve('/kecamatan/[slug]', { slug: k.slug })}
						class="px-1 py-1.5 text-muted underline-offset-4 hover:underline"
					>
						Halaman lengkap
					</a>
				</div>
			</li>
		{/each}
	</ul>
</main>
