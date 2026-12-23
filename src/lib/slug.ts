/** Nama kecamatan → bagian URL, mis. "Karang Moncol" → "karang-moncol". */
export const slugify = (nama: string) => nama.toLowerCase().trim().replace(/\s+/g, '-');
