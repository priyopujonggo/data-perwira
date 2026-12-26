<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { STATUS_LAPORAN } from '#lib/laporan';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tgl = (iso: string) =>
		new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
	const saringan = ['aktif', ...STATUS_LAPORAN, 'semua'];

	// enhance masih berbentuk action ({ destroy }); dibungkus jadi attachment (fungsi pembersih)
	const pasangForm = (node: HTMLFormElement) => {
		const a = enhance(node);
		return () => a.destroy();
	};
</script>

<svelte:head>
	<title>Laporan · Admin</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto max-w-[1200px] px-6 pt-28 pb-20">
	<a href={resolve('/admin')} class="kicker text-muted hover:text-ink">← Panel admin</a>
	<h1 class="mt-2 text-4xl font-bold tracking-tight">Laporan data keliru</h1>

	<nav class="mt-6 flex flex-wrap gap-2 text-sm" aria-label="Saring status">
		{#each saringan as s (s)}
			<a
				href="{resolve('/admin/laporan')}?status={s}"
				aria-current={data.saring === s ? 'true' : undefined}
				class="border px-3 py-1.5 capitalize {data.saring === s
					? 'border-ink bg-ink/10 font-bold'
					: 'border-line text-muted hover:text-ink'}"
			>
				{s}
			</a>
		{/each}
	</nav>

	<ul class="mt-6 grid gap-4">
		{#each data.baris as b (b.id)}
			<li class="border border-line p-4">
				<p class="kicker text-muted">
					{tgl(b.dibuat)} · {b.pelapor ?? 'akun dihapus'}{b.email ? ` (${b.email})` : ''}
				</p>
				<p class="mt-2 text-sm font-semibold">
					{[b.indikator, b.wilayah, b.tahun].filter(Boolean).join(' · ') || 'Tanpa rujukan data'}
				</p>
				<p class="mt-2 whitespace-pre-wrap">{b.pesan}</p>
				<form
					method="POST"
					action="?/status"
					{@attach pasangForm}
					class="mt-4 flex flex-wrap gap-2 text-sm"
				>
					<input type="hidden" name="id" value={b.id} />
					{#each STATUS_LAPORAN as s (s)}
						<button
							name="status"
							value={s}
							disabled={b.status === s}
							class="border px-3 py-1.5 capitalize {b.status === s
								? 'border-signal bg-signal/15 font-bold'
								: 'border-line hover:border-ink'}"
						>
							{s}
						</button>
					{/each}
				</form>
			</li>
		{:else}
			<li class="py-6 text-muted">Tidak ada laporan.</li>
		{/each}
	</ul>
</main>
