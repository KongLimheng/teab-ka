CREATE TABLE "rsvps" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"attending" boolean NOT NULL,
	"guest_count" integer NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
