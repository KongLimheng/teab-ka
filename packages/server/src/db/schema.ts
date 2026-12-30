import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const weddings = pgTable("weddings", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  groomKm: text("groom_km").notNull(),
  groomEn: text("groom_en").notNull(),
  brideKm: text("bride_km").notNull(),
  brideEn: text("bride_en").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  venueKm: text("venue_km").notNull(),
  venueEn: text("venue_en").notNull(),
  mapUrl: text("map_url").notNull().default(""),
  contact: text("contact").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const rsvps = pgTable("rsvps", {
  id: serial("id").primaryKey(),
  weddingId: integer("wedding_id")
    .notNull()
    .references(() => weddings.id),
  name: text("name").notNull(),
  attending: boolean("attending").notNull(),
  guestCount: integer("guest_count").notNull(),
  message: text("message").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
