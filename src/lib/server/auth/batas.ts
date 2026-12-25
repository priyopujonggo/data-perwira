/** Pembatas laju sederhana di memori (cukup untuk satu proses server). */
const catatan = new Map<string, { n: number; reset: number }>();

export function dalamBatas(
	kunci: string,
	maks: number,
	jendelaMs: number,
	sekarang = Date.now()
): boolean {
	if (catatan.size > 5000) for (const [k, v] of catatan) if (v.reset <= sekarang) catatan.delete(k);
	const c = catatan.get(kunci);
	if (!c || c.reset <= sekarang) {
		catatan.set(kunci, { n: 1, reset: sekarang + jendelaMs });
		return true;
	}
	c.n++;
	return c.n <= maks;
}

export function resetBatas(kunci: string) {
	catatan.delete(kunci);
}
