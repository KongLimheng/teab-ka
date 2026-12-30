# AGENTS.md

Guidance for AI coding agents working in this monorepo.

## Layout

- `packages/web`: Vite, React 19, TypeScript, Zustand, Biome. Mobile-first Khmer/English wedding invitation.
- `packages/server`: Express, PostgreSQL, Drizzle ORM, TypeScript.
- `docs/design.md`: design reference. Read it before changing UI.

## Commands

Run from the repo root:

- `npm install`: install all workspaces.
- `npm run dev:web` (http://localhost:5173) and `npm run dev:server` (http://localhost:3000/health).
- `npm run db:migrate -w packages/server`: apply database migrations (needs `packages/server/.env` with `DATABASE_URL`).
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`: the CI gate. All four must pass before a PR.
- `npm run format`: Biome formatting. Run it before committing.

## Review rules

- Keep changes small and scoped to the task. No drive-by refactors.
- Every behaviour change needs a test. Bug fixes need a test that fails without the fix.
- No secrets in code, commits or logs. `.env` stays git-ignored.
- Do not edit committed migrations; add a new one with `db:generate`.
- Do not change `package-lock.json` unless dependencies change on purpose.
- The web app must stay usable on mobile widths and support both Khmer and English text.

## Branch and PR conventions

- Branch from `main`. Names: `feature/<short-slug>`, `fix/<short-slug>`, `chore/<short-slug>`, `docs/<short-slug>`.
- Commit messages: imperative, present tense, under 72 characters for the subject. Example: `Add RSVP form validation`.
- Open PRs as drafts first. The PR description states what changed, why, and how it was tested.
- Squash-merge into `main` once CI is green and one review is approved.
