// Attachment: panggil `saat` sekali ketika elemen cukup masuk layar. Tanpa IntersectionObserver langsung dipanggil.
export const terlihat =
	(saat: () => void, ambang = 0.35) =>
	(node: HTMLElement) => {
		if (typeof IntersectionObserver === 'undefined') {
			saat();
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					io.disconnect();
					saat();
				}
			},
			{ threshold: ambang }
		);
		io.observe(node);
		return () => io.disconnect();
	};
