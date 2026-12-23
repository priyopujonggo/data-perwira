import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { buatKlien, urlDariEnv } from '../src/lib/server/db/klien';

const { db, tutup } = buatKlien(urlDariEnv());
try {
	await migrate(db, { migrationsFolder: 'drizzle' });
	console.log('Migrasi selesai.');
} finally {
	await tutup();
}
