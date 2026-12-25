<!-- Pencarian cepat: Ctrl/⌘+K atau "/" membuka dialog; cari kecamatan, topik, dan halaman. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { kecamatan } from '#lib/data/kecamatan';
	import { topikList, namaTopik } from '#lib/data/indikator';
	import IconSearch from '~icons/material-symbols/search-rounded';

	let { buka = $bindable(false) }: { buka?: boolean } = $props();

	interface Hasil {
		label: string;
		ket: string;
		href: string;
	}

	const norm = (s: string) =>
		s
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '');

	const beranda = resolve('/');
	const semua: Hasil[] = [
		{ label: 'Beranda', ket: 'Halaman', href: beranda },
		{ label: 'Kependudukan', ket: 'Bagian beranda', href: `${beranda}#kependudukan` },
		{ label: 'Wilayah', ket: 'Bagian beranda', href: `${beranda}#wilayah` },
		...topikList.map((t) => ({
			label: namaTopik(t),
			ket: 'Topik',
			href: resolve('/topik/[topik]', { topik: t })
		})),
		...kecamatan.map((k) => ({
			label: `Kec. ${k.nama}`,
			ket: 'Kecamatan',
			href: resolve('/kecamatan/[slug]', { slug: k.slug })
		})),
		{ label: 'Kartu bagikan', ket: 'Halaman', href: resolve('/kartu') },
		{ label: 'Tentang data', ket: 'Halaman', href: resolve('/tentang') },
		{ label: 'Lapor data keliru', ket: 'Halaman', href: resolve('/lapor') }
	];

	let q = $state('');
	let pilih = $state(0);
	let dialog: HTMLDialogElement;
	let input: HTMLInputElement;

	const hasil = $derived.by(() => {
		const k = norm(q.trim());
		return k
			? semua.filter((h) => norm(`${h.label} ${h.ket}`).includes(k)).slice(0, 8)
			: semua.slice(0, 8);
	});

	$effect(() => {
		if (buka && !dialog.open) {
			q = '';
			pilih = 0;
			dialog.showModal();
			input.focus();
		} else if (!buka && dialog.open) dialog.close();
	});

	function pergi(h: Hasil | undefined) {
		if (!h) return;
		buka = false;
		// href di daftar `semua` sudah dibangun dengan resolve()
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(h.href);
	}

	function tekan(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			pilih = Math.min(pilih + 1, hasil.length - 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			pilih = Math.max(pilih - 1, 0);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			pergi(hasil[pilih]);
		}
	}

	function global(e: KeyboardEvent) {
		const ketik =
			e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			buka = !buka;
		} else if (e.key === '/' && !ketik && !e.ctrlKey && !e.metaKey && !e.altKey) {
			e.preventDefault();
			buka = true;
		}
	}
</script>

<svelte:window onkeydown={global} />

<dialog
	bind:this={dialog}
	onclose={() => (buka = false)}
	onclick={(e) => e.target === dialog && (buka = false)}
	aria-label="Pencarian cepat"
	class="m-auto mt-[12vh] w-[min(36rem,92vw)] border-2 border-ink bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
>
	<div class="flex items-center gap-3 border-b border-line px-4">
		<IconSearch class="size-5 text-muted" />
		<input
			bind:this={input}
			bind:value={q}
			oninput={() => (pilih = 0)}
			onkeydown={tekan}
			role="combobox"
			aria-expanded="true"
			aria-controls="hasil-cari"
			aria-activedescendant="cari-{pilih}"
			aria-label="Cari kecamatan, topik, atau halaman"
			placeholder="Cari kecamatan, topik, atau halaman"
			autocomplete="off"
			class="h-14 w-full bg-transparent text-lg outline-none placeholder:text-muted"
		/>
		<kbd class="kicker border border-line px-1.5 py-0.5 text-muted">Esc</kbd>
	</div>
	<ul id="hasil-cari" role="listbox" class="max-h-[50vh] overflow-y-auto p-2">
		{#each hasil as h, i (h.href + h.label)}
			<li
				id="cari-{i}"
				role="option"
				aria-selected={i === pilih}
				class="flex cursor-pointer items-center justify-between gap-4 px-3 py-2.5 {i === pilih
					? 'bg-signal/15 font-semibold'
					: ''}"
				onpointerenter={() => (pilih = i)}
				onclick={() => pergi(h)}
				onkeydown={null}
			>
				<span>{h.label}</span>
				<span class="kicker text-muted">{h.ket}</span>
			</li>
		{:else}
			<li class="px-3 py-6 text-center text-muted">Tidak ada yang cocok.</li>
		{/each}
	</ul>
</dialog>
