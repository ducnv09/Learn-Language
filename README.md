# LearnLang

Upload documents (PDF, Word, Excel, images, TXT/RTF) and let Gemini turn them into flashcard decks, practice exercises and multiple-choice quiz banks.

## Run locally

```bash
docker compose up -d                      # Postgres on :5433, MinIO on :9000 (console :9001)
cp server/.env.example server/.env        # then fill DATABASE_URL, MinIO keys, GEMINI_API_KEY
npm --prefix server install && npm --prefix server run dev   # API on :3001
npm --prefix client install && npm --prefix client run dev   # app on :5173
```

With the compose defaults, `DATABASE_URL=postgresql://postgres:123@localhost:5433/my_database`.
The client calls `http://localhost:3001/api` unless `VITE_API_URL` is set.

| | Client | Server |
|---|---|---|
| Check | `npm run typecheck && npm run lint` | `npm run lint && npm test` |
| Build / start | `npm run build` | `npm start` |

## Server — `server/src`

Express 5 (Node.js, CommonJS), PostgreSQL via `pg`, MinIO for uploaded files, Gemini for generation, zod for validation.

```
config/env.js            validated environment (fails fast on startup)
core/                    db pool + transaction/insertMany, HttpError, validate + error middleware
infrastructure/          storage (MinIO), document text extraction, Gemini client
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
