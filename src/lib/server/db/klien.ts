import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

/** Tipe umum database: sama untuk driver postgres-js (produksi) dan PGlite (uji). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export function urlDariEnv(env: Record<string, string | undefined> = process.env): string {
	const url = env.DATABASE_URL?.trim();
	if (!url) {
		throw new Error(
			'DATABASE_URL belum di-set. Isi .env, mis. DATABASE_URL=postgres://user:sandi@localhost:5432/opendata_pbg'
		);
	}
	return url;
}

export function buatKlien(url: string) {
	const sql = postgres(url, { max: 5 });
	return { db: drizzle(sql, { schema }), tutup: () => sql.end() };
}

export { schema };
