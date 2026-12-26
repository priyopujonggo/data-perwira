<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';

	let { children }: { children: Snippet } = $props();

	// Kartu selalu 1080×1350 (4:5). Pratinjau diperkecil agar SELURUH kartu muat di layar tanpa
	// perlu menggulir; tombol "Ukuran asli" menampilkannya 1:1 untuk screenshot.
	let lebar = $state(1080);
	let tinggi = $state(1350);
	let asli = $state(false);
	const skala = $derived(asli ? 1 : Math.min(1, (lebar - 32) / 1080, (tinggi - 96) / 1350));

	onMount(() => {
		const ukur = () => {
			lebar = window.innerWidth;
			tinggi = window.innerHeight;
		};
		ukur();
		window.addEventListener('resize', ukur);
		return () => window.removeEventListener('resize', ukur);
	});
</script>

<div class="min-h-dvh bg-surface">
	<div class="flex items-center justify-between gap-3 px-4 py-3 text-sm font-bold print:hidden">
		<a
			href={resolve('/kartu')}
			class="rounded-full border-2 border-ink px-4 py-2 hover:bg-ink hover:text-paper"
		>
			← Semua kartu
		</a>
		<button
			type="button"
			onclick={() => (asli = !asli)}
			class="rounded-full border-2 border-ink px-4 py-2 hover:bg-ink hover:text-paper"
			aria-pressed={asli}
		>
			{asli ? 'Muat di layar' : 'Ukuran asli 1080×1350'}
		</button>
	</div>
	<div class="overflow-x-auto pb-8">
		<div style="width:{1080 * skala}px;height:{1350 * skala}px;margin-inline:auto">
			<div style="width:1080px;height:1350px;transform:scale({skala});transform-origin:top left">
				{@render children()}
			</div>
		</div>
	</div>
</div>
