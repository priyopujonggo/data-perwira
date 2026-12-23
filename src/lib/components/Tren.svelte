<script lang="ts">
	import { fmt, type TitikTahun } from '#lib/data/kecamatan';

	interface Props {
		titik: TitikTahun[];
		/** nama untuk label aksesibilitas, mis. "Kec. Kalimanah" */
		nama: string;
		/** ukuran huruf legenda dalam px; bawaan mengikuti .kicker */
		legenda?: number;
	}
	let { titik, nama, legenda }: Props = $props();

	const W = 640;
	const H = 280;
	const PAD = { k: 8, a: 28, b: 44, ki: 8 };
	const maks = $derived(Math.max(...titik.map((t) => t.jiwa)));
	const lebar = $derived((W - PAD.k - PAD.ki) / titik.length);
	const tinggi = H - PAD.a - PAD.b;
	const kolom = $derived(
		titik.map((t, i) => {
			const h = (t.jiwa / maks) * tinggi;
			const w = Math.min(96, lebar * 0.62);
			return { ...t, x: PAD.ki + i * lebar + (lebar - w) / 2, w, h, y: PAD.a + tinggi - h };
		})
	);
	const id = `arsir-${Math.random().toString(36).slice(2, 8)}`;
</script>

<figure class="w-full">
	<svg
		viewBox="0 0 {W} {H}"
		class="w-full"
		role="img"
		aria-label="Jumlah penduduk {nama} per tahun: {titik
			.map((t) => `${t.tahun} ${fmt(t.jiwa)} jiwa`)
			.join(', ')}"
	>
		<defs>
			<pattern
				{id}
				width="8"
				height="8"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<rect width="8" height="8" style="fill:var(--t-surface)" />
				<line x1="0" y1="0" x2="0" y2="8" stroke-width="4" style="stroke:var(--t-signal)" />
			</pattern>
		</defs>
		<line
			x1="0"
			x2={W}
			y1={PAD.a + tinggi}
			y2={PAD.a + tinggi}
			style="stroke:var(--t-ink)"
			stroke-width="2"
		/>
		{#each kolom as k (k.tahun)}
			<rect
				x={k.x}
				y={k.y}
				width={k.w}
				height={k.h}
				style="fill:{k.jenis === 'proyeksi'
					? `url(#${id})`
					: 'var(--t-signal)'};stroke:var(--t-signal)"
				stroke-width="2"
			/>
			<text
				x={k.x + k.w / 2}
				y={k.y - 8}
				text-anchor="middle"
				class="num"
				font-size="15"
				font-weight="600"
				style="fill:var(--t-ink)"
			>
				{fmt(k.jiwa)}
			</text>
			<text
				x={k.x + k.w / 2}
				y={PAD.a + tinggi + 22}
				text-anchor="middle"
				class="num"
				font-size="15"
				style="fill:var(--t-ink)"
			>
				{k.tahun}
			</text>
			<text
				x={k.x + k.w / 2}
				y={PAD.a + tinggi + 38}
				text-anchor="middle"
				font-size="11"
				letter-spacing="0.06em"
				style="fill:var(--t-muted)"
			>
				{k.jenis === 'sensus' ? 'SENSUS' : k.jenis === 'proyeksi' ? 'PROYEKSI' : 'DATA'}
			</text>
		{/each}
	</svg>
	<figcaption
		class="kicker mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-muted"
		style={legenda ? `font-size:${legenda}px` : undefined}
	>
		<span class="inline-flex items-center gap-2">
			<span class="inline-block size-3 bg-signal"></span> hasil pencacahan (sensus)
		</span>
		<span class="inline-flex items-center gap-2">
			<svg class="size-3" viewBox="0 0 12 12" aria-hidden="true">
				<rect width="12" height="12" style="fill:var(--t-surface);stroke:var(--t-signal)" /><path
					d="M0 12L12 0M-3 3L3 -3M9 15L15 9"
					style="stroke:var(--t-signal)"
					stroke-width="2"
				/>
			</svg> proyeksi (perkiraan)
		</span>
	</figcaption>
</figure>
