CREATE TABLE "impor_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"indikator" text NOT NULL,
	"tahun" text NOT NULL,
	"baru" integer NOT NULL,
	"berubah" integer NOT NULL,
	"tetap" integer NOT NULL,
	"catatan" text
);
--> statement-breakpoint
CREATE TABLE "indikator" (
	"kode" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"satuan" text NOT NULL,
	"topik" text NOT NULL,
	"deskripsi" text,
	"bps_var" integer
);
--> statement-breakpoint
CREATE TABLE "nilai" (
	"indikator" text NOT NULL,
	"wilayah" text NOT NULL,
	"tahun" integer NOT NULL,
	"nilai" double precision NOT NULL,
	"sumber" text NOT NULL,
	"diperbarui" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nilai_indikator_wilayah_tahun_pk" PRIMARY KEY("indikator","wilayah","tahun")
);
--> statement-breakpoint
CREATE TABLE "wilayah" (
	"kode" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"slug" text NOT NULL,
	"tingkat" text NOT NULL,
	"induk" text,
	"luas_km2" double precision,
	"luas_sumber" text
);
--> statement-breakpoint
ALTER TABLE "nilai" ADD CONSTRAINT "nilai_indikator_indikator_kode_fk" FOREIGN KEY ("indikator") REFERENCES "public"."indikator"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nilai" ADD CONSTRAINT "nilai_wilayah_wilayah_kode_fk" FOREIGN KEY ("wilayah") REFERENCES "public"."wilayah"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wilayah" ADD CONSTRAINT "wilayah_induk_wilayah_kode_fk" FOREIGN KEY ("induk") REFERENCES "public"."wilayah"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nilai_wilayah_idx" ON "nilai" USING btree ("wilayah");--> statement-breakpoint
CREATE UNIQUE INDEX "wilayah_tingkat_slug_uq" ON "wilayah" USING btree ("tingkat","slug");