CREATE TYPE "public"."peran" AS ENUM('admin', 'pengguna');--> statement-breakpoint
CREATE TABLE "akun_oauth" (
	"provider" text NOT NULL,
	"id_provider" text NOT NULL,
	"pengguna_id" text NOT NULL,
	"dibuat" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "akun_oauth_provider_id_provider_pk" PRIMARY KEY("provider","id_provider")
);
--> statement-breakpoint
CREATE TABLE "pengguna" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"nama" text NOT NULL,
	"avatar" text,
	"peran" "peran" DEFAULT 'pengguna' NOT NULL,
	"sandi_hash" text,
	"email_terverifikasi" boolean DEFAULT false NOT NULL,
	"dibuat" timestamp with time zone DEFAULT now() NOT NULL,
	"terakhir_masuk" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sesi" (
	"id" text PRIMARY KEY NOT NULL,
	"pengguna_id" text NOT NULL,
	"kedaluwarsa" timestamp with time zone NOT NULL,
	"dibuat" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "akun_oauth" ADD CONSTRAINT "akun_oauth_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "akun_oauth_pengguna_idx" ON "akun_oauth" USING btree ("pengguna_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pengguna_email_uq" ON "pengguna" USING btree ("email");--> statement-breakpoint
CREATE INDEX "sesi_pengguna_idx" ON "sesi" USING btree ("pengguna_id");