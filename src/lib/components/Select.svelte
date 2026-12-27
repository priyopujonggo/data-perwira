<script lang="ts" generics="O extends { value: string; label: string }">
	import { Select } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import IconExpand from '~icons/material-symbols/expand-more-rounded';
	import IconCheck from '~icons/material-symbols/check-rounded';

	interface Props {
		value: string;
		opsi: O[];
		/** nama aksesibel untuk tombol pemicu */
		label: string;
		/** kelas tambahan untuk tombol pemicu (warna/ukuran sesuai tempatnya) */
		class?: string;
		/** tampilan tombol pemicu; default: label opsi terpilih */
		pemicu?: Snippet<[O | undefined]>;
		/** tampilan satu opsi di dalam daftar; default: labelnya */
		tampil?: Snippet<[O]>;
		onchange?: (nilai: string) => void;
	}
	let {
		value = $bindable(),
		opsi,
		label,
		class: kelas = '',
		pemicu,
		tampil,
		onchange
	}: Props = $props();

	const terpilih = $derived(opsi.find((o) => o.value === value));
</script>

<!--
	Dropdown kustom di atas bits-ui (mesin yang sama dengan shadcn-svelte): keyboard (panah, Home/End,
	ketik huruf, Enter, Esc), ARIA listbox, dan posisi otomatis. Semua warna dari token tema, jadi
	selalu terbaca di tema gelap maupun terang.
-->
<Select.Root type="single" bind:value items={opsi} onValueChange={(v) => onchange?.(v)}>
	<Select.Trigger
		aria-label={label}
		class="group inline-flex items-center justify-between gap-2 rounded-card text-left transition-colors {kelas}"
	>
		{#if pemicu}
			{@render pemicu(terpilih)}
		{:else}
			<span class="truncate">{terpilih?.label}</span>
		{/if}
		<IconExpand class="size-5 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
	</Select.Trigger>
	<Select.Portal>
		<Select.Content
			sideOffset={6}
			align="start"
			class="pop z-[70] rounded-card border-2 border-ink bg-surface text-ink shadow-[6px_6px_0_0_var(--t-ink)]"
			style="min-width: var(--bits-select-anchor-width, 12rem)"
		>
			<Select.Viewport
				class="scroll-panel max-h-[min(22rem,var(--bits-select-content-available-height,22rem))] overflow-y-auto p-1.5"
			>
				{#each opsi as o (o.value)}
					<Select.Item
						value={o.value}
						label={o.label}
						class="flex cursor-pointer items-center gap-3 rounded-tile px-3 py-2.5 text-base font-semibold outline-none select-none data-[highlighted]:bg-signal data-[highlighted]:text-on-signal data-[selected]:text-signal data-[highlighted]:data-[selected]:text-on-signal"
					>
						{#snippet children({ selected })}
							{#if tampil}
								{@render tampil(o)}
							{:else}
								<span class="truncate">{o.label}</span>
							{/if}
							{#if selected}
								<IconCheck class="ml-auto size-5 shrink-0" />
							{/if}
						{/snippet}
					</Select.Item>
				{/each}
			</Select.Viewport>
		</Select.Content>
	</Select.Portal>
</Select.Root>
