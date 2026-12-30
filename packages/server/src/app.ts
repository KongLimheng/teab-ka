import { createHash, timingSafeEqual } from "node:crypto";
import { asc, desc, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import express, { type ErrorRequestHandler, type Response } from "express";
import { rsvps, weddings } from "./db/schema.js";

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
  const startsAt = new Date(str("startsAt") ?? "");
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  if (!groomKm || !groomEn || !brideKm || !brideEn) return null;
  if (!venueKm || !venueEn || Number.isNaN(startsAt.getTime())) return null;
  // Only web links: the value becomes an href on the public page.
  if (mapUrl === null || (mapUrl && !/^https?:\/\//i.test(mapUrl))) return null;
  if (contact === null) return null;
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
  };
}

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
  app.use(express.json({ limit: "10kb" }));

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
    if (!/^[1-9]\d{0,8}$/.test(id)) return undefined;
    const [row] = await db
      .select()
      .from(weddings)
      .where(eq(weddings.id, Number(id)));
    return row;
  }

  app.get("/api/weddings/:slug", async (req, res) => {
    const wedding = await bySlug(req.params.slug);
    if (!wedding) return notFound(res);
    res.json(wedding);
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
