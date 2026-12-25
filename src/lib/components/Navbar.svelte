<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ThemePicker from './ThemePicker.svelte';
	import Logo from './Logo.svelte';
	import IconGroups from '~icons/material-symbols/groups-rounded';
	import IconTrend from '~icons/material-symbols/trending-up-rounded';
	import { tahunList } from '#lib/data/kecamatan';
	import { topikList } from '#lib/data/indikator';
	import IconMap from '~icons/material-symbols/map-rounded';
	import IconBank from '~icons/material-symbols/account-balance-rounded';
	import IconLand from '~icons/material-symbols/landscape-rounded';
	import IconSchool from '~icons/material-symbols/school-rounded';
	import IconMenu from '~icons/material-symbols/menu-rounded';
	import IconClose from '~icons/material-symbols/close-rounded';
	import IconSearch from '~icons/material-symbols/search-rounded';
	import IconPerson from '~icons/material-symbols/person-rounded';

	let { bukaCari }: { bukaCari: () => void } = $props();

	// siap = bagiannya sudah ada di halaman; yang belum ditampilkan nonaktif, bukan tautan mati
	const nav: {
		id: string;
		label: string;
		ikon: typeof IconGroups;
		siap: boolean;
		topik?: string;
	}[] = [
		{ id: 'kependudukan', label: 'Kependudukan', ikon: IconGroups, siap: true },
		// hanya ada bila data punya lebih dari satu tahun
		...(tahunList.length > 1
			? [{ id: 'perubahan', label: 'Perubahan', ikon: IconTrend, siap: true }]
			: []),
		{ id: 'wilayah', label: 'Wilayah', ikon: IconMap, siap: true },
		{ id: 'anggaran', label: 'Anggaran', ikon: IconBank, siap: false },
		{
			id: 'pendidikan',
			label: 'Pendidikan',
			ikon: IconSchool,
			siap: topikList.includes('pendidikan'),
			topik: 'pendidikan'
		},
		{
			id: 'lahan',
			label: 'Lahan',
			ikon: IconLand,
			siap: topikList.includes('lahan'),
			topik: 'lahan'
		}
	];

	// Hanya satu menu yang boleh aktif: di halaman topik menu topiknya, di beranda menu bagian
	// yang sedang dibaca, di halaman lain tidak ada.
	const diBeranda = $derived(page.route.id === '/');
	const aktif = (n: (typeof nav)[number]) =>
		n.topik ? page.params.topik === n.topik : diBeranda && aktifId === n.id;

	let aktifId = $state('');
	let bergulir = $state(false);
	let progres = $state(0);
	let menu = $state(false);
	// null = belum tahu / tamu. Situs ini prerender, jadi status login diambil di klien.
	let saya = $state<{ nama: string; avatar: string | null } | null>(null);
	const inisial = $derived(saya?.nama.trim().charAt(0).toUpperCase() ?? '');

	async function muatSaya() {
		try {
			const r = await fetch(resolve('/api/saya'));
			if (!r.ok) return;
			const d = (await r.json()) as { pengguna: { nama: string; avatar: string | null } | null };
			saya = d.pengguna;
		} catch {
			// hosting statis tanpa server: tombol tetap "Masuk"
		}
	}

	onMount(() => {
		void muatSaya();
		let menunggu = false;
		const hitung = () => {
			menunggu = false;
			bergulir = window.scrollY > 8;
			const maks = document.documentElement.scrollHeight - window.innerHeight;
			progres = maks > 0 ? Math.min(1, window.scrollY / maks) : 0;
		};
		const saatScroll = () => {
			if (!menunggu) {
				menunggu = true;
				requestAnimationFrame(hitung);
			}
		};
		hitung();
		window.addEventListener('scroll', saatScroll, { passive: true });
		window.addEventListener('resize', saatScroll, { passive: true });

		return () => {
			window.removeEventListener('scroll', saatScroll);
			window.removeEventListener('resize', saatScroll);
		};
	});

	// Scrollspy dibangun ulang tiap pindah rute: elemen bagian beranda baru ada setelah halamannya
	// dirender, dan harus dilepas saat meninggalkan beranda (kalau tidak, menu terakhir tetap menempel).
	$effect(() => {
		if (!diBeranda) {
			aktifId = '';
			return;
		}
		let io: IntersectionObserver | undefined;
		const raf = requestAnimationFrame(() => {
			io = new IntersectionObserver(
				(entri) => {
					for (const e of entri) if (e.isIntersecting) aktifId = e.target.id;
				},
				{ rootMargin: '-40% 0px -55% 0px' }
			);
			for (const id of ['beranda', ...nav.filter((n) => n.siap && !n.topik).map((n) => n.id)]) {
				const el = document.getElementById(id);
				if (el) io.observe(el);
			}
		});
		return () => {
			cancelAnimationFrame(raf);
			io?.disconnect();
		};
	});
</script>

<svelte:window onkeydown={(e: KeyboardEvent) => e.key === 'Escape' && (menu = false)} />

<header class="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6">
	<div
		class="relative mx-auto max-w-[1200px] border border-line shadow-lg shadow-black/15 backdrop-blur-xl transition-[background-color] duration-200 {menu
			? 'rounded-3xl bg-surface'
			: bergulir
				? 'rounded-full bg-surface/75'
				: 'rounded-full bg-surface/45'}"
	>
		<div class="mx-auto flex h-[4.5rem] items-center justify-between gap-3 pr-3 pl-4">
			<a
				href="{resolve('/')}#beranda"
				class="flex items-center gap-2 text-lg font-extrabold tracking-tight"
			>
				<Logo />
				<span class="lg:hidden xl:inline">Data Perwira</span>
			</a>

			<nav
				class="hidden items-center gap-1 text-xs font-medium lg:flex"
				aria-label="Bagian halaman"
			>
				{#each nav as n (n.id)}
					{@const Ikon = n.ikon}
					{#if n.siap}
						{@const kelas = `flex flex-col items-center gap-1 rounded-2xl px-3 py-2 transition-colors hover:bg-ink/10 hover:text-ink ${aktif(n) ? 'bg-signal/15 text-ink' : 'text-muted'}`}
						{#snippet isi()}
							<Ikon class="size-[22px]" />{n.label}
						{/snippet}
						{#if n.topik}
							<a
								href={resolve('/topik/[topik]', { topik: n.topik })}
								aria-current={aktif(n) ? 'location' : undefined}
								class={kelas}
							>
								{@render isi()}
							</a>
						{:else}
							<a
								href="{resolve('/')}#{n.id}"
								aria-current={aktif(n) ? 'location' : undefined}
								class={kelas}
							>
								{@render isi()}
							</a>
						{/if}
					{:else}
						<span
							class="flex cursor-not-allowed flex-col items-center gap-1 px-3 py-2 text-muted/60"
							aria-disabled="true"
							title="Segera hadir"
						>
							<Ikon class="size-[22px]" />{n.label}
						</span>
					{/if}
				{/each}
			</nav>

			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={bukaCari}
					class="grid size-11 place-items-center rounded-full border border-line hover:border-ink"
					aria-label="Cari (Ctrl+K)"
					title="Cari (Ctrl+K)"
				>
					<IconSearch class="size-5" />
				</button>
				<ThemePicker />
				{#if saya}
					<a
						href={resolve('/akun')}
						class="grid size-11 place-items-center overflow-hidden rounded-full border border-line bg-signal/15 text-sm font-extrabold hover:border-ink"
						aria-label="Akun {saya.nama}"
						title={saya.nama}
					>
						{#if saya.avatar}
							<img
								src={saya.avatar}
								alt=""
								class="size-full object-cover"
								referrerpolicy="no-referrer"
							/>
						{:else}
							{inisial}
						{/if}
					</a>
				{:else}
					<a
						href={resolve('/masuk')}
						class="flex h-11 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-bold hover:border-ink"
					>
						<IconPerson class="size-5" /><span class="hidden sm:inline">Masuk</span>
					</a>
				{/if}
				<button
					type="button"
					class="grid size-11 place-items-center rounded-full border border-line hover:border-ink lg:hidden"
					aria-label={menu ? 'Tutup menu' : 'Buka menu'}
					aria-expanded={menu}
					aria-controls="menu-mobil"
					onclick={() => (menu = !menu)}
				>
					{#if menu}<IconClose class="size-6" />{:else}<IconMenu class="size-6" />{/if}
				</button>
			</div>
		</div>

		{#if menu}
			<nav
				id="menu-mobil"
				class="border-t border-line px-6 py-3 lg:hidden"
				aria-label="Bagian halaman"
			>
				<ul>
					{#each nav as n (n.id)}
						{@const Ikon = n.ikon}
						<li>
							{#if n.siap}
								{@const kelasM = `flex items-center gap-3 py-3 text-lg font-bold ${aktif(n) ? 'text-signal' : ''}`}
								{#if n.topik}
									<a
										href={resolve('/topik/[topik]', { topik: n.topik })}
										onclick={() => (menu = false)}
										class={kelasM}
									>
										<Ikon class="size-6" />{n.label}
									</a>
								{:else}
									<a href="{resolve('/')}#{n.id}" onclick={() => (menu = false)} class={kelasM}>
										<Ikon class="size-6" />{n.label}
									</a>
								{/if}
							{:else}
								<span
									class="flex items-center gap-3 py-3 text-lg font-bold text-muted/70"
									aria-disabled="true"
								>
									<Ikon class="size-6" />{n.label}
									<span class="kicker ml-auto border border-current px-2 py-0.5">Segera</span>
								</span>
							{/if}
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		<!-- Indikator progres baca -->
		<div class="absolute inset-x-9 -bottom-px h-0.5" aria-hidden="true">
			<div class="h-full origin-left bg-signal" style="transform: scaleX({progres})"></div>
		</div>
	</div>
</header>
