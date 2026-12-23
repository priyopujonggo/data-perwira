// Parallax berbasis scroll dengan satu listener bersama (rAF), memakai properti CSS `translate`/`scale`
// agar tidak bentrok dengan transform lain pada elemen yang sama.
//   kecepatan > 0 : elemen tertinggal (tampak lebih jauh / di belakang)
//   kecepatan < 0 : elemen mendahului scroll (tampak lebih dekat)
//   skala         : pertambahan skala per 1000px scroll (opsional)
// Dinonaktifkan bila pengguna memilih prefers-reduced-motion.
interface Opsi {
	kecepatan: number;
	skala?: number;
	/** batas scroll (px) setelah itu efek berhenti; default 1,5x tinggi layar */
	batas?: number;
}
const terpasang = new Map<HTMLElement, Opsi>();
let menunggu = false;
let mendengar = false;

function gambar() {
	menunggu = false;
	const y = window.scrollY;
	for (const [el, o] of terpasang) {
		const s = Math.min(y, o.batas ?? window.innerHeight * 1.5);
		el.style.translate = `0 ${(s * o.kecepatan).toFixed(1)}px`;
		if (o.skala) el.style.scale = String(1 + (s / 1000) * o.skala);
	}
}
function saatScroll() {
	if (!menunggu) {
		menunggu = true;
		requestAnimationFrame(gambar);
	}
}

export function parallax(node: HTMLElement, opsi: Opsi) {
	if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
		return;
	terpasang.set(node, opsi);
	if (!mendengar) {
		window.addEventListener('scroll', saatScroll, { passive: true });
		window.addEventListener('resize', saatScroll, { passive: true });
		mendengar = true;
	}
	gambar();
	return {
		update(o: Opsi) {
			terpasang.set(node, o);
			gambar();
		},
		destroy() {
			terpasang.delete(node);
			node.style.translate = '';
			node.style.scale = '';
			if (terpasang.size === 0 && mendengar) {
				window.removeEventListener('scroll', saatScroll);
				window.removeEventListener('resize', saatScroll);
				mendengar = false;
			}
		}
	};
}
