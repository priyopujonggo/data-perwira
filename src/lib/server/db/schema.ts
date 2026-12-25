import {
	type AnyPgColumn,
	boolean,
	doublePrecision,
	index,
	integer,
	pgEnum,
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

/**
 * Akun pengguna. Satu orang = satu baris, apa pun cara masuknya (sandi, Google, GitHub).
 * `peran` admin hanya diberikan lewat login OAuth dengan email terverifikasi yang tercantum di ADMIN_EMAIL.
 */
export const peranEnum = pgEnum('peran', ['admin', 'pengguna']);

export const pengguna = pgTable(
	'pengguna',
	{
		id: text('id').primaryKey(),
		/** Selalu huruf kecil dan sudah di-trim. */
		email: text('email').notNull(),
		nama: text('nama').notNull(),
		avatar: text('avatar'),
		peran: peranEnum('peran').notNull().default('pengguna'),
		/** Format scrypt$N$r$p$garam$hash. Null bila akun hanya memakai OAuth. */
		sandiHash: text('sandi_hash'),
		/** True hanya bila penyedia OAuth menyatakan email ini terverifikasi. Daftar manual belum diverifikasi. */
		emailTerverifikasi: boolean('email_terverifikasi').notNull().default(false),
		dibuat: timestamp('dibuat', { withTimezone: true }).notNull().defaultNow(),
		terakhirMasuk: timestamp('terakhir_masuk', { withTimezone: true })
	},
	(t) => [uniqueIndex('pengguna_email_uq').on(t.email)]
);

/** Tautan akun OAuth (provider + id di sisi provider) ke pengguna. */
export const akunOauth = pgTable(
	'akun_oauth',
	{
		provider: text('provider').notNull(),
		idProvider: text('id_provider').notNull(),
		penggunaId: text('pengguna_id')
			.notNull()
			.references(() => pengguna.id, { onDelete: 'cascade' }),
		dibuat: timestamp('dibuat', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		primaryKey({ columns: [t.provider, t.idProvider] }),
		index('akun_oauth_pengguna_idx').on(t.penggunaId)
	]
);

/** Sesi login. `id` adalah SHA-256 dari token di cookie, jadi bocornya tabel ini tidak membocorkan sesi aktif. */
export const sesi = pgTable(
	'sesi',
	{
		id: text('id').primaryKey(),
		penggunaId: text('pengguna_id')
			.notNull()
			.references(() => pengguna.id, { onDelete: 'cascade' }),
		kedaluwarsa: timestamp('kedaluwarsa', { withTimezone: true }).notNull(),
		dibuat: timestamp('dibuat', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [index('sesi_pengguna_idx').on(t.penggunaId)]
);

/** Laporan warga tentang data yang tampak keliru. Tetap tersimpan walau akun pelapor dihapus. */
export const statusLaporanEnum = pgEnum('status_laporan', [
	'baru',
	'diproses',
	'selesai',
	'ditolak'
]);

export const laporan = pgTable(
	'laporan',
	{
		id: text('id').primaryKey(),
		penggunaId: text('pengguna_id').references(() => pengguna.id, { onDelete: 'set null' }),
		/** Opsional: data mana yang dimaksud. Teks bebas dari form, bukan kunci asing. */
		indikator: text('indikator'),
		wilayah: text('wilayah'),
		tahun: integer('tahun'),
		pesan: text('pesan').notNull(),
		status: statusLaporanEnum('status').notNull().default('baru'),
		dibuat: timestamp('dibuat', { withTimezone: true }).notNull().defaultNow(),
		ditangani: timestamp('ditangani', { withTimezone: true })
	},
	(t) => [index('laporan_status_idx').on(t.status, t.dibuat)]
);
