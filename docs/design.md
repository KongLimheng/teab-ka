# my-teab-ka: Wedding Invitation Site

## Summary
A mobile-first, bilingual (Khmer / English) wedding invitation website. Guests open one page, read the couple's details, see the event schedule and venue, can RSVP, and can play background music.

## Monorepo structure (already scaffolded)
- `packages/web`: Vite, React 19, TypeScript, Zustand, Biome. Entry `src/main.tsx`, root `src/App.tsx`, state `src/store.ts`.
- `packages/server`: Express 5, PostgreSQL, Drizzle ORM. Entry `src/index.ts`, schema `src/db/schema.ts`, DB client `src/db/index.ts`.
- Root scripts: `dev:web`, `dev:server`, `build`, `lint`, `typecheck` (run across workspaces).

## Sections of the page
1. Hero: couple names (Khmer and English), date, cover image.
2. Welcome message: short greeting in both languages.
3. Event details: ceremony and reception, date, time, venue, map link.
4. Countdown to the wedding day.
5. Gallery: a few couple photos.
6. RSVP form: name, attending yes/no, number of guests, message.
7. Footer: contact and thank-you line.
8. Language toggle: Khmer / English, switches all text.
9. Music control: play/pause background song, off by default (browsers block autoplay).

## Data
- `rsvps`: id, guest name, attending (bool), guest count, message, created_at.
- `weddings`: id, slug, couple names and venue (Khmer and English), start time, map link, contact. Each RSVP belongs to one wedding.
- Public endpoints: `GET /health`, `GET /api/weddings/:slug`, `POST /api/weddings/:slug/rsvp`.
- Admin endpoints (need `ADMIN_TOKEN`): `/api/admin/weddings` (CRUD) and `/api/admin/weddings/:id/rsvps`.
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
  - Music starts only after the guest presses play.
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
7. Music never plays until the guest presses play.
8. RSVP form shows a success message after a successful submit and an error message on failure.
9. Automated tests cover the API and the RSVP form and pass.
