// Dipakai sebagai attachment: {@attach muncul({ jenis: 'sapu' })}
// Efek muncul saat elemen masuk layar (sekali saja), memakai Web Animations API.
// Konten tetap terlihat tanpa JavaScript dan untuk yang memilih prefers-reduced-motion;
// elemen yang sudah terlihat saat dimuat tidak dianimasikan agar tidak berkedip.
//   jenis 'naik' : naik 28px sambil memudar (default)
//   jenis 'sapu' : disapu dari kiri ke kanan seperti stabilo (untuk judul berlatar warna)
//   jenis 'zoom' : membesar dari 94%
//   urut         : animasikan anak langsung satu per satu (jeda `jeda` ms per anak, maks 12)
interface Opsi {
	jenis?: 'naik' | 'sapu' | 'zoom';
	urut?: boolean;
	delay?: number;
	jeda?: number;
}

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

function bingkai(jenis: NonNullable<Opsi['jenis']>): [Keyframe, Keyframe] {
	if (jenis === 'sapu') {
		return [
			{ clipPath: 'inset(0 100% 0 0)', opacity: 1 },
			{ clipPath: 'inset(0 0 0 0)', opacity: 1 }
		];
	}
	if (jenis === 'zoom') {
		return [
			{ opacity: 0, transform: 'scale(0.94)' },
			{ opacity: 1, transform: 'none' }
		];
	}
	return [
		{ opacity: 0, transform: 'translateY(28px)' },
		{ opacity: 1, transform: 'none' }
	];
}

export const muncul =
	(opsi: Opsi = {}) =>
	(node: HTMLElement) => {
		if (
			typeof IntersectionObserver === 'undefined' ||
			matchMedia('(prefers-reduced-motion: reduce)').matches
		)
			return;
		const { jenis = 'naik', urut = false, delay = 0, jeda = 70 } = opsi;
		const r = node.getBoundingClientRect();
		if (r.top < window.innerHeight * 0.92 && r.bottom > 0) return; // sudah terlihat

		const sasaran = urut
			? Array.from(node.children).filter((c): c is HTMLElement => c instanceof HTMLElement)
			: [node];
		for (const el of sasaran) el.style.opacity = '0';

		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				io.disconnect();
				sasaran.forEach((el, i) => {
					el.animate(bingkai(jenis), {
						duration: jenis === 'sapu' ? 650 : 750,
						delay: delay + Math.min(i, 12) * jeda,
						easing: EASE,
						fill: 'backwards'
					});
					el.style.opacity = '';
				});
			},
			{ rootMargin: '0px 0px -12% 0px', threshold: 0.05 }
		);
		io.observe(node);
		return () => {
			io.disconnect();
			for (const el of sasaran) el.style.opacity = '';
		};
	};
