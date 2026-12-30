CREATE TABLE "weddings" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"groom_km" text NOT NULL,
	"groom_en" text NOT NULL,
	"bride_km" text NOT NULL,
	"bride_en" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"venue_km" text NOT NULL,
	"venue_en" text NOT NULL,
	"map_url" text DEFAULT '' NOT NULL,
	"contact" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weddings_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "rsvps" ADD COLUMN "wedding_id" integer;--> statement-breakpoint
-- Keep RSVPs made before multiple weddings: attach them to a placeholder wedding.
INSERT INTO "weddings" ("slug", "groom_km", "groom_en", "bride_km", "bride_en", "starts_at", "venue_km", "venue_en")
SELECT 'default', 'ឈ្មោះកូនកំលោះ', 'Groom Name', 'ឈ្មោះកូនក្រមុំ', 'Bride Name', '2027-06-12T17:00:00+07:00', 'ឈ្មោះទីកន្លែង រាជធានីភ្នំពេញ', 'Venue name, Phnom Penh'
WHERE EXISTS (SELECT 1 FROM "rsvps");--> statement-breakpoint
UPDATE "rsvps" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'default');--> statement-breakpoint
ALTER TABLE "rsvps" ALTER COLUMN "wedding_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE no action ON UPDATE no action;