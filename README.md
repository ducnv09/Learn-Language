# LearnLang

Upload documents (PDF, Word, Excel, images, TXT/RTF) and let Gemini turn them into flashcard decks, practice exercises and multiple-choice quiz banks.

## Run locally

```bash
docker compose up -d                      # Postgres on :5433
cp server/.env.example server/.env        # then fill DATABASE_URL and GEMINI_API_KEY
npm --prefix server install && npm --prefix server run dev   # API on :3001
npm --prefix client install && npm --prefix client run dev   # app on :5173
```

With the compose defaults, `DATABASE_URL=postgresql://postgres:123@localhost:5433/my_database`.
The client calls `http://localhost:3001/api` unless `VITE_API_URL` is set.

| | Client | Server |
|---|---|---|
| Check | `npm run typecheck && npm run lint` | `npm run lint && npm test` |
| Build / start | `npm run build` | `npm start` |

## Deploy (free tiers)

- **API** on Render from `render.yaml` (Blueprint). Deploys each push to `main` once GitHub CI is green.
- **Database** on Neon (Postgres). The API creates/updates tables from `server/db/schema.sql` on every start.
- **Web app** on Vercel (root directory `client`, env `VITE_API_URL=https://<render-service>.onrender.com/api`). Deploys each push.
- Set `APP_PASSWORD` on Render; the web app asks for it once per browser. Set `CORS_ORIGIN` to the Vercel URL.

## Server — `server/src`

Express 5 (Node.js, CommonJS), PostgreSQL via `pg` (uploaded files are kept in Postgres until generation reads them), Gemini for generation, zod for validation.

```
config/env.js            validated environment (fails fast on startup)
core/                    db pool + transaction/insertMany + migrate, HttpError, validate / password / error middleware
infrastructure/          document text extraction, Gemini client
modules/<feature>/       one folder per feature:
  <name>.routes.js         URL → validate(schema) → controller
  <name>.schema.js         zod schemas for params/body
  <name>.controller.js     HTTP only: read req.valid, call the service, send JSON
  <name>.service.js        business rules, 404s, transactions; may call other modules' services/repositories
  <name>.repository.js     SQL only; methods take an optional `db` so they can join a transaction
routes.js                mounts every module under /api
app.js / server.js       express app / process entry
```

Conventions: throw `HttpError` (or `badRequest` / `orNotFound`) instead of writing error responses; Express 5 forwards rejected promises to the error handler, so no try/catch in controllers. Validate every request with a zod schema in the route. Add a module by copying `modules/decks` and mounting its router in `routes.js`.

## Client — `client/src`

React 19 + Vite + TypeScript, Tailwind CSS v4, shadcn/ui (Radix), TanStack Query, React Router.

```
app/                     providers, router (lazy-loaded pages), app layout
components/ui/           shadcn/ui components (generated; add more with `npx shadcn@latest add <name>`)
components/common/       app-wide building blocks (PageHeader, EmptyState, ConfirmDialog, AnswerOption…)
features/<feature>/
  api.ts                   query keys, react-query hooks and prefetch helpers for this feature
  components/              components used by this feature
  pages/                   route pages (default export, lazy-loaded)
hooks/  lib/  types/     shared hooks, api client + query client + cn(), API types
index.css                Tailwind entry and theme tokens (light + dark)
```

Conventions: server data goes through the feature's `api.ts` hooks (never `fetch` in components); styles use Tailwind classes and the theme tokens in `index.css` (`bg-brand-soft`, `text-success-ink`, …) rather than raw colors; import with the `@/` alias.
