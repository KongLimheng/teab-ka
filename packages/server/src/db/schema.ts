import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Uint8Array }>({ dataType: () => "bytea" });

export const programmeIcons = [
  "rings",
  "bowl",
  "betel",
  "meal",
  "fruit",
  "scissors",
] as const;

export type ProgrammeItem = {
  at: string;
  km: string;
  en: string;
  icon: (typeof programmeIcons)[number];
};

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
  // One name per line.
  groomParentsKm: text("groom_parents_km").notNull().default(""),
  groomParentsEn: text("groom_parents_en").notNull().default(""),
  brideParentsKm: text("bride_parents_km").notNull().default(""),
  brideParentsEn: text("bride_parents_en").notNull().default(""),
  programme: jsonb("programme").$type<ProgrammeItem[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const photoKinds = ["groom", "bride", "gallery", "qr"] as const;

export const photos = pgTable(
  "photos",
  {
    // Random, because anyone who has the id can open the photo.
    id: uuid("id").primaryKey().defaultRandom(),
    position: serial("position").notNull(),
    weddingId: integer("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: photoKinds }).notNull(),
    type: text("type").notNull(),
    data: bytea("data").notNull(),
  },
  (t) => [index("photos_wedding_id_idx").on(t.weddingId)],
);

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
