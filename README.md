# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.12.1 create --template minimal --types ts --no-add-ons --no-install data-purbalingga
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## Database (Postgres)

Sumber kebenaran data adalah Postgres; situs tetap statis (prerender) dan membaca JSON hasil ekspor, jadi database hanya dibutuhkan saat impor/ekspor dan nanti saat fitur login.

```sh
cp .env.example .env            # isi DATABASE_URL (dan BPS_KEY)
bun run db:migrate              # buat tabel (migrasi ada di drizzle/)
bun run db:impor                # peta.json + penduduk.json -> database
bun run db:ekspor               # database -> penduduk.json (sebelum build)
bun run db:ekspor --cek         # cek berkas sama dengan database (keluar 1 bila beda)
bun run db:uji                  # uji lapisan DB dengan PGlite, tanpa menyentuh database kamu
```

Alur data baru: `python3 scripts/bps_etl.py ambil ... --gabung` → `bun run db:impor` → `bun run db:ekspor` → `bun run build`.
Ubah skema di `src/lib/server/db/schema.ts`, lalu `bun run db:generate` dan `bun run db:migrate`.
