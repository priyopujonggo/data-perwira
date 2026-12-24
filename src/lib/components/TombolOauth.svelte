<!-- Tombol masuk dengan penyedia OAuth. Hanya penyedia yang kuncinya sudah diisi yang ditampilkan. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	interface Props {
		penyedia: { id: 'google' | 'github'; label: string }[];
		next?: string;
	}
	let { penyedia, next = '' }: Props = $props();
</script>

{#if penyedia.length}
	<div class="grid gap-3">
		{#each penyedia as p (p.id)}
			<a
				href="{resolve('/auth/[provider]', { provider: p.id })}{next
					? `?next=${encodeURIComponent(next)}`
					: ''}"
				data-sveltekit-reload
				class="flex items-center justify-center gap-3 border border-line bg-surface px-4 py-3 font-semibold hover:border-ink"
			>
				{#if p.id === 'google'}
					<svg viewBox="0 0 24 24" class="size-5" aria-hidden="true">
						<path
							fill="#4285F4"
							d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9Z"
						/>
						<path
							fill="#34A853"
							d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"
						/>
						<path
							fill="#FBBC05"
							d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.4a12 12 0 0 0 0 10.8l4-3.1Z"
						/>
						<path
							fill="#EA4335"
							d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
						/>
					</svg>
				{:else}
					<svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
						<path
							d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z"
						/>
					</svg>
				{/if}
				Lanjut dengan {p.label}
			</a>
		{/each}
	</div>
{/if}
