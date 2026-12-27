<script lang="ts">
	import Select from './Select.svelte';
	import { themes, TEMA_AWAL, adaTema, selaraskanWarnaBrowser } from '#lib/themes';
	import IconPalette from '~icons/material-symbols/palette-rounded';

	type Opsi = { value: string; label: string };
	const opsi: Opsi[] = themes.map((t) => ({ value: t.id, label: t.label }));
	let tema = $state<string>(TEMA_AWAL);

	// Ambil tema yang sudah diterapkan skrip di app.html (hindari berkedip)
	$effect(() => {
		const t = document.documentElement.dataset.theme ?? '';
		tema = adaTema(t) ? t : TEMA_AWAL;
		selaraskanWarnaBrowser();
	});

	function ganti(id: string) {
		document.documentElement.dataset.theme = id;
		selaraskanWarnaBrowser();
		try {
			localStorage.setItem('theme', id);
		} catch {
			/* penyimpanan bisa diblokir; tema tetap berlaku untuk sesi ini */
		}
	}
</script>

<Select
	bind:value={tema}
	{opsi}
	label="Pilih tema warna"
	onchange={ganti}
	class="kicker h-10 rounded-full border border-line px-3 hover:border-ink data-[state=open]:border-ink sm:h-11"
>
	{#snippet pemicu(o: Opsi | undefined)}
		<IconPalette class="size-5 shrink-0" />
		<span class="hidden max-w-[9rem] truncate sm:inline">{o?.label}</span>
	{/snippet}
	{#snippet tampil(o: Opsi)}
		<!-- tiap kotak contoh memakai data-theme sendiri, jadi warnanya selalu milik tema itu -->
		<span
			data-theme={o.value}
			class="flex h-5 w-14 shrink-0 overflow-hidden border border-ink/30"
			aria-hidden="true"
		>
			<span class="flex-[2]" style="background:var(--t-paper)"></span>
			<span class="flex-1" style="background:var(--t-signal)"></span>
			<span class="flex-1" style="background:var(--t-cobalt)"></span>
			<span class="flex-1" style="background:var(--t-sun)"></span>
		</span>
		<span class="truncate">{o.label}</span>
	{/snippet}
</Select>
