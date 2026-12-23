// Treemap "squarified" (Bruls dkk.). Koordinat keluaran berada di ruang W x H.
export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

export function squarify<T extends { value: number }>(
	items: T[],
	W: number,
	H: number
): (T & Rect)[] {
	const total = items.reduce((a, i) => a + i.value, 0);
	const scale = (W * H) / total;
	const nodes = items.map((i) => ({ ...i, area: i.value * scale })).sort((a, b) => b.area - a.area);
	const out: (T & Rect)[] = [];
	let x = 0,
		y = 0,
		w = W,
		h = H;

	const worst = (row: { area: number }[], side: number) => {
		const s = row.reduce((a, n) => a + n.area, 0);
		const mx = Math.max(...row.map((n) => n.area));
		const mn = Math.min(...row.map((n) => n.area));
		return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn));
	};

	const layout = (row: typeof nodes) => {
		const s = row.reduce((a, n) => a + n.area, 0);
		if (w >= h) {
			const cw = s / h;
			let cy = y;
			for (const n of row) {
				const nh = n.area / cw;
				out.push({ ...n, x, y: cy, w: cw, h: nh });
				cy += nh;
			}
			x += cw;
			w -= cw;
		} else {
			const rh = s / w;
			let cx = x;
			for (const n of row) {
				const nw = n.area / rh;
				out.push({ ...n, x: cx, y, w: nw, h: rh });
				cx += nw;
			}
			y += rh;
			h -= rh;
		}
	};

	let row: typeof nodes = [];
	let i = 0;
	while (i < nodes.length) {
		const side = Math.min(w, h);
		const next = nodes[i];
		if (row.length === 0 || worst([...row, next], side) <= worst(row, side)) {
			row.push(next);
			i++;
		} else {
			layout(row);
			row = [];
		}
	}
	if (row.length) layout(row);
	return out;
}
