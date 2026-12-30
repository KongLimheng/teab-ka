CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"position" serial NOT NULL,
	"wedding_id" integer NOT NULL,
	"kind" text NOT NULL,
	"type" text NOT NULL,
	"data" "bytea" NOT NULL
);
--> statement-breakpoint
ALTER TABLE "weddings" ADD COLUMN "groom_parents_km" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "weddings" ADD COLUMN "groom_parents_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "weddings" ADD COLUMN "bride_parents_km" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "weddings" ADD COLUMN "bride_parents_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "weddings" ADD COLUMN "programme" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photos_wedding_id_idx" ON "photos" USING btree ("wedding_id");