import { createHash, timingSafeEqual } from "node:crypto";
import { and, asc, count, desc, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import express, { type ErrorRequestHandler, type Response } from "express";
import {
  type ProgrammeItem,
  photoKinds,
  photos,
  programmeIcons,
  rsvps,
  weddings,
} from "./db/schema.js";

const MAX_GALLERY = 30;

function parseRsvp(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const message = typeof b.message === "string" ? b.message.trim() : "";
  const { attending, guestCount } = b;
  if (!name || name.length > 100 || message.length > 1000) return null;
  if (typeof attending !== "boolean") return null;
  if (typeof guestCount !== "number" || !Number.isInteger(guestCount))
    return null;
  if (guestCount < 0 || guestCount > 10) return null;
  return { name, attending, guestCount, message };
}

function parseProgramme(value: unknown): ProgrammeItem[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 40) return null;
  const items: ProgrammeItem[] = [];
  for (const entry of value) {
    const { at, km, en, icon } = (entry ?? {}) as Record<string, unknown>;
    const time = new Date(typeof at === "string" ? at : "");
    const known = programmeIcons.find((name) => name === icon);
    if (Number.isNaN(time.getTime()) || !known) return null;
    if (typeof km !== "string" || typeof en !== "string") return null;
    if (!km.trim() || !en.trim() || km.length > 200 || en.length > 200)
      return null;
    items.push({
      at: time.toISOString(),
      km: km.trim(),
      en: en.trim(),
      icon: known,
    });
  }
  return items.sort((a, b) => a.at.localeCompare(b.at));
}

// The type comes from the file itself, never from what the sender claims.
function imageType(data: Buffer) {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])))
    return "image/jpeg";
  if (data.subarray(0, 8).toString("latin1") === "\x89PNG\r\n\x1a\n")
    return "image/png";
  if (
    data.subarray(0, 4).toString("latin1") === "RIFF" &&
    data.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "image/webp";
  return null;
}

function parseWedding(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const str = (key: string, max = 200) => {
    const v = b[key];
    return typeof v === "string" && v.trim().length <= max ? v.trim() : null;
  };
  const slug = str("slug", 60);
  const groomKm = str("groomKm");
  const groomEn = str("groomEn");
  const brideKm = str("brideKm");
  const brideEn = str("brideEn");
  const venueKm = str("venueKm");
  const venueEn = str("venueEn");
  const mapUrl = str("mapUrl", 500);
  const contact = str("contact");
  // Added later than the fields above, so they may be left out.
  const optional = (key: string) => (b[key] === undefined ? "" : str(key, 400));
  const groomParentsKm = optional("groomParentsKm");
  const groomParentsEn = optional("groomParentsEn");
  const brideParentsKm = optional("brideParentsKm");
  const brideParentsEn = optional("brideParentsEn");
  const programme = parseProgramme(b.programme);
  const startsAt = new Date(str("startsAt") ?? "");
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  if (!groomKm || !groomEn || !brideKm || !brideEn) return null;
  if (!venueKm || !venueEn || Number.isNaN(startsAt.getTime())) return null;
  // Only web links: the value becomes an href on the public page.
  if (mapUrl === null || (mapUrl && !/^https?:\/\//i.test(mapUrl))) return null;
  if (contact === null || programme === null) return null;
  if (groomParentsKm === null || groomParentsEn === null) return null;
  if (brideParentsKm === null || brideParentsEn === null) return null;
  return {
    slug,
    groomKm,
    groomEn,
    brideKm,
    brideEn,
    startsAt,
    venueKm,
    venueEn,
    mapUrl,
    contact,
    groomParentsKm,
    groomParentsEn,
    brideParentsKm,
    brideParentsEn,
    programme,
  };
}

const isId = (id: string) => /^[1-9]\d{0,8}$/.test(id);
const isUuid = (id: string) =>
  /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);

const sha = (value: string) => createHash("sha256").update(value).digest();

function isUniqueViolation(err: unknown) {
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}

const notFound = (res: Response) => {
  res.status(404).json({ error: "Not found" });
};

export function createApp<T extends PgQueryResultHKT>(
  db: PgDatabase<T, Record<string, unknown>>,
  adminToken?: string,
) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  async function bySlug(slug: string) {
    const [row] = await db
      .select()
      .from(weddings)
      .where(eq(weddings.slug, slug));
    return row;
  }

  async function byId(id: string) {
    if (!isId(id)) return undefined;
    const [row] = await db
      .select()
      .from(weddings)
      .where(eq(weddings.id, Number(id)));
    return row;
  }

  const photosOf = (weddingId: number) =>
    db
      .select({ id: photos.id, kind: photos.kind })
      .from(photos)
      .where(eq(photos.weddingId, weddingId))
      .orderBy(asc(photos.position));

  app.get("/api/weddings/:slug", async (req, res) => {
    const wedding = await bySlug(req.params.slug);
    if (!wedding) return notFound(res);
    res.json({ ...wedding, photos: await photosOf(wedding.id) });
  });

  app.get("/api/photos/:id", async (req, res) => {
    if (!isUuid(req.params.id)) return notFound(res);
    const [photo] = await db
      .select()
      .from(photos)
      .where(eq(photos.id, req.params.id));
    if (!photo) return notFound(res);
    // A photo never changes: a new upload gets a new id.
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.set("X-Content-Type-Options", "nosniff");
    res.type(photo.type).send(Buffer.from(photo.data));
  });

  app.post("/api/weddings/:slug/rsvp", async (req, res) => {
    const rsvp = parseRsvp(req.body);
    if (!rsvp) {
      res.status(400).json({ error: "Invalid RSVP" });
      return;
    }
    const wedding = await bySlug(req.params.slug);
    if (!wedding) return notFound(res);
    const [row] = await db
      .insert(rsvps)
      .values({ ...rsvp, weddingId: wedding.id })
      .returning();
    res.status(201).json(row);
  });

  const admin = express.Router();

  // Without ADMIN_TOKEN every admin request is refused.
  admin.use((req, res, next) => {
    const given = req.get("authorization") ?? "";
    if (adminToken && timingSafeEqual(sha(given), sha(`Bearer ${adminToken}`)))
      return next();
    res.status(401).json({ error: "Unauthorized" });
  });

  admin.get("/weddings", async (_req, res) => {
    res.json(await db.select().from(weddings).orderBy(asc(weddings.startsAt)));
  });

  admin.post("/weddings", async (req, res) => {
    const wedding = parseWedding(req.body);
    if (!wedding) {
      res.status(400).json({ error: "Invalid wedding" });
      return;
    }
    const [row] = await db.insert(weddings).values(wedding).returning();
    res.status(201).json(row);
  });

  admin.get("/weddings/:id", async (req, res) => {
    const wedding = await byId(req.params.id);
    if (!wedding) return notFound(res);
    res.json(wedding);
  });

  admin.put("/weddings/:id", async (req, res) => {
    const values = parseWedding(req.body);
    if (!values) {
      res.status(400).json({ error: "Invalid wedding" });
      return;
    }
    const wedding = await byId(req.params.id);
    if (!wedding) return notFound(res);
    const [row] = await db
      .update(weddings)
      .set(values)
      .where(eq(weddings.id, wedding.id))
      .returning();
    res.json(row);
  });

  // A wedding with RSVPs is kept, so guest replies are never lost by accident.
  admin.delete("/weddings/:id", async (req, res) => {
    const wedding = await byId(req.params.id);
    if (!wedding) return notFound(res);
    const replies = await db
      .select({ id: rsvps.id })
      .from(rsvps)
      .where(eq(rsvps.weddingId, wedding.id))
      .limit(1);
    if (replies.length) {
      res.status(409).json({ error: "Wedding has RSVPs" });
      return;
    }
    await db.delete(weddings).where(eq(weddings.id, wedding.id));
    res.status(204).end();
  });

  admin.get("/weddings/:id/rsvps", async (req, res) => {
    const wedding = await byId(req.params.id);
    if (!wedding) return notFound(res);
    res.json(
      await db
        .select()
        .from(rsvps)
        .where(eq(rsvps.weddingId, wedding.id))
        .orderBy(desc(rsvps.id)),
    );
  });

  admin.get("/weddings/:id/photos", async (req, res) => {
    const wedding = await byId(req.params.id);
    if (!wedding) return notFound(res);
    res.json(await photosOf(wedding.id));
  });

  admin.post(
    "/weddings/:id/photos/:kind",
    express.raw({ type: "image/*", limit: "3mb" }),
    async (req, res) => {
      const kind = photoKinds.find((name) => name === req.params.kind);
      const wedding = await byId(String(req.params.id));
      if (!wedding || !kind) return notFound(res);
      const type = Buffer.isBuffer(req.body) ? imageType(req.body) : null;
      if (!type) {
        res.status(400).json({ error: "Invalid photo" });
        return;
      }
      const same = and(eq(photos.weddingId, wedding.id), eq(photos.kind, kind));
      if (kind === "gallery") {
        const [{ total }] = await db
          .select({ total: count() })
          .from(photos)
          .where(same);
        if (total >= MAX_GALLERY) {
          res.status(409).json({ error: "Gallery is full" });
          return;
        }
      }
      const row = await db.transaction(async (tx) => {
        // Everything but the gallery holds one photo: the new one replaces it.
        if (kind !== "gallery") await tx.delete(photos).where(same);
        const [added] = await tx
          .insert(photos)
          .values({ weddingId: wedding.id, kind, type, data: req.body })
          .returning({ id: photos.id, kind: photos.kind });
        return added;
      });
      res.status(201).json(row);
    },
  );

  admin.delete("/photos/:id", async (req, res) => {
    if (!isUuid(req.params.id)) return notFound(res);
    const gone = await db
      .delete(photos)
      .where(eq(photos.id, req.params.id))
      .returning({ id: photos.id });
    if (!gone.length) return notFound(res);
    res.status(204).end();
  });

  app.use("/api/admin", admin);

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (isUniqueViolation(err)) {
      res.status(409).json({ error: "Slug already used" });
      return;
    }
    const status = err.status ?? 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: "Request failed" });
  };
  app.use(onError);

  return app;
}
