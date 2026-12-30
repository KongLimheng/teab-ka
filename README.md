# my-teab-ka

Mobile-first Khmer/English wedding invitation.

- `packages/web`: Vite, React 19, TypeScript, Zustand, Biome
- `packages/server`: Express, PostgreSQL, Drizzle ORM

## Setup

```sh
npm install
```

Copy `packages/server/.env.example` to `packages/server/.env`, set `DATABASE_URL` and `ADMIN_TOKEN` (the password for `/admin`), then:

```sh
npm run db:migrate -w packages/server
```

A local database with Docker:

```sh
docker run -d --name my-teab-ka-db -e POSTGRES_USER=teab -e POSTGRES_PASSWORD=teab -e POSTGRES_DB=my_teab_ka -p 127.0.0.1:5439:5432 postgres:16-alpine
```

## Run

```sh
npm run dev:web      # http://localhost:5173/admin, invitations at /w/<link name>
npm run dev:server   # http://localhost:3000/health
```

## Test

```sh
npm test
npm run typecheck
npm run lint
npm run build
```
