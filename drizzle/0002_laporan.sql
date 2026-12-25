CREATE TYPE "public"."status_laporan" AS ENUM('baru', 'diproses', 'selesai', 'ditolak');--> statement-breakpoint
CREATE TABLE "laporan" (
	"id" text PRIMARY KEY NOT NULL,
	"pengguna_id" text,
	"indikator" text,
	"wilayah" text,
	"tahun" integer,
	"pesan" text NOT NULL,
	"status" "status_laporan" DEFAULT 'baru' NOT NULL,
	"dibuat" timestamp with time zone DEFAULT now() NOT NULL,
	"ditangani" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "laporan" ADD CONSTRAINT "laporan_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "laporan_status_idx" ON "laporan" USING btree ("status","dibuat");