import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		// Ikon Material Symbols dipakai lewat impor '~icons/material-symbols/<nama>' (hanya yang dipakai yang ikut bundle)
		Icons({ compiler: 'svelte' }),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-node: halaman publik tetap statis (prerender), tetapi /masuk, /daftar, /akun, /admin dan /auth/*
			// butuh server. Pindah ke Vercel/Cloudflare nanti cukup mengganti adapter ini.
			adapter: adapter(),

			prerender: {
				// Kartu pertumbuhan hanya ada bila data punya >= 2 tahun; tanpa itu rutenya sah tidak punya halaman
				handleUnseenRoutes: 'ignore'
			}
		})
	]
});
