// Daftar tema yang bisa dipilih. Nilai warna ada di src/app.css ([data-theme='id']).
// `gelap` hanya untuk label/ikon pemilih; color-scheme sebenarnya diatur di CSS.
export const themes = [
	{ id: 'malam', label: 'Malam', gelap: true },
	{ id: 'siang', label: 'Siang', gelap: false },
	{ id: 'tokyo', label: 'Tokyo Night', gelap: true },
	{ id: 'mocha', label: 'Catppuccin Mocha', gelap: true },
	{ id: 'gruvbox', label: 'Gruvbox', gelap: true },
	{ id: 'nord', label: 'Nord', gelap: true },
	{ id: 'rosepine', label: 'Rosé Pine', gelap: true },
	{ id: 'everforest', label: 'Everforest', gelap: true },
	{ id: 'latte', label: 'Catppuccin Latte', gelap: false }
] as const;
export type ThemeId = (typeof themes)[number]['id'];
export const TEMA_AWAL: ThemeId = 'malam';
export const adaTema = (id: string | null): id is ThemeId => themes.some((t) => t.id === id);

// Samakan warna bilah browser (meta theme-color) dengan latar tema yang aktif
export function selaraskanWarnaBrowser(): void {
	const paper = getComputedStyle(document.documentElement).getPropertyValue('--t-paper').trim();
	if (!paper) return;
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper);
}
