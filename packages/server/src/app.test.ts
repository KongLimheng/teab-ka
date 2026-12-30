import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { photos, rsvps, weddings } from "./db/schema.js";

const db = drizzle(new PGlite());
const app = createApp(db, "test-token");
const valid = { name: "Sok", attending: true, guestCount: 2, message: "Hi" };
const wedding = {
  slug: "sok-dara",
  groomKm: "សុខ",
  groomEn: "Sok",
  brideKm: "ដារា",
  brideEn: "Dara",
  startsAt: "2027-06-12T10:00:00.000Z",
  venueKm: "ភ្នំពេញ",
  venueEn: "Phnom Penh",
  mapUrl: "https://example.com/map",
  contact: "012",
  groomParentsKm: "លោក ក\nលោកស្រី ខ",
  groomParentsEn: "Mr. K\nMrs. Kh",
  brideParentsKm: "",
  brideParentsEn: "",
  programme: [
    {
      at: "2027-06-12T00:15:00.000Z",
      km: "ហែជំនូន",
      en: "Procession",
      icon: "fruit",
    },
  ],
};
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const auth = { Authorization: "Bearer test-token" };
const rsvpUrl = `/api/weddings/${wedding.slug}/rsvp`;
let id: number;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  const res = await request(app)
    .post("/api/admin/weddings")
    .set(auth)
    .send(wedding);
  id = res.body.id;
});

describe("public wedding API", () => {
  it("returns a wedding by slug, 404 otherwise", async () => {
    const res = await request(app).get(`/api/weddings/${wedding.slug}`);
    expect(res.body).toMatchObject(wedding);
    expect((await request(app).get("/api/weddings/nope")).status).toBe(404);
  });

  it("stores a valid RSVP on that wedding", async () => {
    const res = await request(app).post(rsvpUrl).send(valid);
    expect(res.status).toBe(201);
    expect(
      await db.select().from(rsvps).where(eq(rsvps.weddingId, id)),
    ).toMatchObject([valid]);
  });

  it("rejects an RSVP for an unknown wedding", async () => {
    const res = await request(app).post("/api/weddings/nope/rsvp").send(valid);
    expect(res.status).toBe(404);
  });

  it.each([
    { ...valid, name: "  " },
    { ...valid, attending: "yes" },
    { ...valid, guestCount: -1 },
    { ...valid, guestCount: 11 },
    { ...valid, guestCount: 1.5 },
  ])("rejects %o with 400", async (body) => {
    expect((await request(app).post(rsvpUrl).send(body)).status).toBe(400);
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await request(app)
      .post(rsvpUrl)
      .set("Content-Type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
  });
});

describe("admin API", () => {
  it("refuses requests without the token", async () => {
    expect((await request(app).get("/api/admin/weddings")).status).toBe(401);
    const closed = await request(createApp(db))
      .get("/api/admin/weddings")
      .set("Authorization", "Bearer ");
    expect(closed.status).toBe(401);
  });

  it("lists, updates and shows RSVPs", async () => {
    const put = await request(app)
      .put(`/api/admin/weddings/${id}`)
      .set(auth)
      .send({ ...wedding, venueEn: "Siem Reap" });
    expect(put.body.venueEn).toBe("Siem Reap");
    const list = await request(app).get("/api/admin/weddings").set(auth);
    expect(list.body).toHaveLength(1);
    const replies = await request(app)
      .get(`/api/admin/weddings/${id}/rsvps`)
      .set(auth);
    expect(replies.body).toMatchObject([valid]);
  });

  it.each([
    [{ ...wedding, slug: "Bad Slug" }, 400],
    [{ ...wedding, slug: "x", mapUrl: "javascript:alert(1)" }, 400],
    [{ ...wedding, slug: "x", startsAt: "soon" }, 400],
    [{ ...wedding, slug: "x", programme: [{ at: "soon" }] }, 400],
    [
      {
        ...wedding,
        slug: "x",
        programme: [{ ...wedding.programme[0], icon: "nope" }],
      },
      400,
    ],
    [wedding, 409],
  ])("rejects creating %o with %i", async (body, status) => {
    const res = await request(app)
      .post("/api/admin/weddings")
      .set(auth)
      .send(body);
    expect(res.status).toBe(status);
  });

  const upload = (kind: string, body: Buffer, type = "image/jpeg") =>
    request(app)
      .post(`/api/admin/weddings/${id}/photos/${kind}`)
      .set(auth)
      .set("Content-Type", type)
      .send(body);

  it("stores photos and serves them on the public page", async () => {
    const first = await upload("groom", jpeg);
    expect(first.status).toBe(201);
    const second = await upload("groom", jpeg);
    await upload("gallery", jpeg);
    const added = await upload("gallery", jpeg);
    const page = await request(app).get(`/api/weddings/${wedding.slug}`);
    // The new portrait replaced the old one, the gallery kept both.
    expect(page.body.photos.map((p: { kind: string }) => p.kind)).toEqual([
      "groom",
      "gallery",
      "gallery",
    ]);
    // Nobody can find photos by counting.
    expect(second.body.id).toMatch(/^[\da-f-]{36}$/);
    expect((await request(app).get("/api/photos/1")).status).toBe(404);
    const file = await request(app).get(`/api/photos/${second.body.id}`);
    expect(file.headers["content-type"]).toBe("image/jpeg");
    expect(file.body.equals(jpeg)).toBe(true);
    expect(
      (await request(app).get(`/api/photos/${first.body.id}`)).status,
    ).toBe(404);
    const gone = `/api/admin/photos/${added.body.id}`;
    expect((await request(app).delete(gone)).status).toBe(401);
    expect((await request(app).delete(gone).set(auth)).status).toBe(204);
    expect((await request(app).delete(gone).set(auth)).status).toBe(404);
  });

  it("refuses files that are not photos", async () => {
    const svg = Buffer.from("<svg onload='alert(1)'/>");
    expect((await upload("gallery", svg, "image/svg+xml")).status).toBe(400);
    expect((await upload("gallery", svg)).status).toBe(400);
    expect((await upload("other", jpeg)).status).toBe(404);
    const big = Buffer.concat([jpeg, Buffer.alloc(3 * 1024 * 1024)]);
    expect((await upload("gallery", big)).status).toBe(413);
    const noToken = await request(app)
      .post(`/api/admin/weddings/${id}/photos/gallery`)
      .set("Content-Type", "image/jpeg")
      .send(jpeg);
    expect(noToken.status).toBe(401);
  });

  it("refuses a photo when the gallery is full", async () => {
    await db.insert(photos).values(
      Array.from({ length: 30 }, () => ({
        weddingId: id,
        kind: "gallery" as const,
        type: "image/jpeg",
        data: jpeg,
      })),
    );
    expect((await upload("gallery", jpeg)).status).toBe(409);
    expect((await upload("groom", jpeg)).status).toBe(201);
  });

  it("deletes only weddings without RSVPs", async () => {
    const url = `/api/admin/weddings/${id}`;
    expect((await request(app).delete(url).set(auth)).status).toBe(409);
    await db.delete(rsvps);
    expect((await request(app).delete(url).set(auth)).status).toBe(204);
    expect(await db.select().from(weddings)).toEqual([]);
    expect(await db.select().from(photos)).toEqual([]);
  });
});
