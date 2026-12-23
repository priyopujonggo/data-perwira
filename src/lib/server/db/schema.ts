import {
	type AnyPgColumn,
	doublePrecision,
	index,
	integer,
	pgTable,
	primaryKey,
	serial,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';

/**
 * Model data: satu tabel nilai "panjang" (indikator × wilayah × tahun).
 * Topik baru (anggaran, pendidikan, ...) cukup menambah baris di `indikator`,
 * tanpa tabel baru.
 */

/** Wilayah administrasi: kabupaten dan kecamatannya. Kode mengikuti BPS/Kemendagri, mis. 33.03.01. */
export const wilayah = pgTable(
	'wilayah',
	{
		kode: text('kode').primaryKey(),
		nama: text('nama').notNull(),
		slug: text('slug').notNull(),
		tingkat: text('tingkat', { enum: ['kabupaten', 'kecamatan'] }).notNull(),
		induk: text('induk').references((): AnyPgColumn => wilayah.kode),
		/** km², dihitung dari geometri batas wilayah (BIG), bukan angka resmi BPS */
		luasKm2: doublePrecision('luas_km2'),
		luasSumber: text('luas_sumber')
	},
	(t) => [
		// kabupaten dan kecamatan boleh sama nama (Purbalingga), jadi slug unik per tingkat
		uniqueIndex('wilayah_tingkat_slug_uq').on(t.tingkat, t.slug)
	]
);

/** Definisi satu ukuran, mis. "penduduk" (jiwa). `bpsVar` = id variabel di BPS WebAPI bila ada. */
export const indikator = pgTable('indikator', {
	kode: text('kode').primaryKey(),
	nama: text('nama').notNull(),
	satuan: text('satuan').notNull(),
	topik: text('topik').notNull(),
	deskripsi: text('deskripsi'),
	bpsVar: integer('bps_var')
});

/** Nilai indikator untuk satu wilayah pada satu tahun. */
export const nilai = pgTable(
	'nilai',
	{
		indikator: text('indikator')
			.notNull()
			.references(() => indikator.kode),
		wilayah: text('wilayah')
			.notNull()
			.references(() => wilayah.kode),
		tahun: integer('tahun').notNull(),
		nilai: doublePrecision('nilai').notNull(),
		/** asal angka, mis. "BPS, Sensus Penduduk 2010" */
		sumber: text('sumber').notNull(),
		diperbarui: timestamp('diperbarui', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		primaryKey({ columns: [t.indikator, t.wilayah, t.tahun] }),
		index('nilai_wilayah_idx').on(t.wilayah)
	]
);

/** Riwayat impor, supaya terlihat kapan dan dari mana data masuk. */
export const imporLog = pgTable('impor_log', {
	id: serial('id').primaryKey(),
	waktu: timestamp('waktu', { withTimezone: true }).notNull().defaultNow(),
	indikator: text('indikator').notNull(),
	tahun: text('tahun').notNull(),
	baru: integer('baru').notNull(),
	berubah: integer('berubah').notNull(),
	tetap: integer('tetap').notNull(),
	catatan: text('catatan')
});
