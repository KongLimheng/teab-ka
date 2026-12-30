# my-teab-ka: Wedding Invitation Site

## Summary
A mobile-first, bilingual (Khmer / English) wedding invitation website. Guests open one page, read the couple's details, see the event schedule and venue, can RSVP, and can play background music.

## Monorepo structure (already scaffolded)
- `packages/web`: Vite, React 19, TypeScript, Zustand, Biome. Entry `src/main.tsx`, root `src/App.tsx`, state `src/store.ts`.
- `packages/server`: Express 5, PostgreSQL, Drizzle ORM. Entry `src/index.ts`, schema `src/db/schema.ts`, DB client `src/db/index.ts`.
- Root scripts: `dev:web`, `dev:server`, `build`, `lint`, `typecheck` (run across workspaces).

## Look
Antique gold relief on dark olive, taken from the reference video. The pictures in `packages/web/public/art` are original and drawn by `packages/web/art/make_art.py`. Khmer headings use Moulpali, English headings Great Vibes. Key headings show both languages.

## Sections of the page, in order
1. Doors: ribbon-tied doors with a bow. A tap unties the bow, opens the doors and starts the music.
2. Hero: floral arch with the couple's names and the date.
3. Invitation: parents of both sides, the formal Khmer wording, then the English wording.
4. Envelope: a tap opens it and shows the card.
5. Countdown between two columns.
6. Groom and bride: a portrait each, or the first letter of the name when there is no photo.
7. Our journey: up to six photos as an album page, and a full-screen view of all of them.
8. Programme: a winding road through the events, grouped by day.
9. Event details: date, time, venue, map link and a calendar file.
10. Wedding gift: QR code that opens full screen.
11. Dress code for men and women.
12. RSVP form: name, attending yes/no, number of guests, message.
13. Thank you and contact.

Sections 7, 8 and 10 are left out when they have nothing to show. A language button, a music button and a reading-progress line stay on screen. The RSVP form and language button are ours; the video has neither.

## Data
- `rsvps`: id, guest name, attending (bool), guest count, message, created_at.
- `weddings`: id, slug, couple names and venue (Khmer and English), start time, map link, contact, parents (one name per line) and `programme` (time, Khmer, English, icon). Each RSVP belongs to one wedding.
- `photos`: id (random, so photos cannot be found by counting), position, wedding, kind (`groom`, `bride`, `gallery`, `qr`), type, data. Kept in PostgreSQL. The admin page shrinks them to 1600px before upload; 3 MB each and 30 gallery photos at most.
- Public endpoints: `GET /health`, `GET /api/weddings/:slug`, `POST /api/weddings/:slug/rsvp`, `GET /api/photos/:id`.
- Admin endpoints (need `ADMIN_TOKEN`): `/api/admin/weddings` (CRUD), `/api/admin/weddings/:id/rsvps`, `/api/admin/weddings/:id/photos/:kind` and `/api/admin/photos/:id`.
- Web pages: `/w/:slug` (invitation), `/admin` (dashboard).

## Non-goals (for now)
- Guest login, payments.

---

# Task list for the Developer agent

- [ ] **T1 Setup DB**
  - Set `DATABASE_URL` locally.
  - Define the `rsvps` table in `packages/server/src/db/schema.ts`.
  - Run `npm run db:generate -w packages/server` and `npm run db:migrate -w packages/server`.
  - Done when: the table exists and the migration applies cleanly on an empty database.

- [ ] **T2 API for RSVP**
  - Add `POST /api/rsvp` with validation (name required, guest count 0 to 10).
  - Done when: a valid request stores a row and returns 201; an invalid one returns 400.

- [ ] **T3 Build UI sections**
  - Build sections 1 to 8 in `packages/web/src`, mobile-first, in order.
  - Wire the RSVP form to `POST /api/rsvp`.
  - Done when: every section renders at 375px width and the form submits and shows a success message.

- [ ] **T4 Language toggle**
  - Store the language in Zustand, default Khmer, persist the choice.
  - Done when: switching language changes all visible text without reload.

- [ ] **T5 Add music**
  - Add an audio element with a play/pause control (section 9).
  - Music starts with the tap that opens the doors.
  - Done when: the control toggles playback and the state shows correctly on screen.

- [ ] **T6 Tests**
  - Add a test runner for the server (API tests) and the web app (component tests for RSVP form and language toggle).
  - Done when: `npm test` runs and passes; `npm run typecheck`, `npm run lint`, and `npm run build` also pass.

---

# Acceptance criteria

1. `npm install` at the root succeeds with no errors.
2. `npm run typecheck`, `npm run lint`, and `npm run build` pass for all workspaces.
3. Migrations apply to an empty PostgreSQL database.
4. `POST /api/rsvp` returns 201 for valid input and 400 for invalid input, and the row is stored.
5. The page is usable at 375px width with no horizontal scrolling.
6. All text switches between Khmer and English from the toggle.
7. Music never plays before the guest taps to open the doors, and the music button stops it.
8. RSVP form shows a success message after a successful submit and an error message on failure.
9. Automated tests cover the API and the RSVP form and pass.
