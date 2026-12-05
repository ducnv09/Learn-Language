# LearnLang — notes for Claude

Personal app (single user; runs locally or on free-tier hosting) for learning vocabulary and exam prep: upload documents → Gemini generates flashcard decks, exercises and multiple-choice quiz banks. UI copy is Vietnamese; code, comments and API errors are English.

## Run & check

```bash
docker compose up -d                       # Postgres :5433 (postgres/123, db my_database)
npm --prefix server run dev                # API :3001 (needs server/.env, see .env.example)
npm --prefix client run dev                # app :5173
npm --prefix client run typecheck && npm --prefix client run lint
npm --prefix server run lint && npm --prefix server test   # tests need no DB
```

CI (`.github/workflows/ci.yml`) runs exactly those checks plus `vite build` on push to main / PRs. Dev machine is Windows (Git Bash + PowerShell).

## Layout

- `server/src` — Express 5, CommonJS, zod, pg, Gemini.
  - `modules/<feature>/<name>.{routes,schema,controller,service,repository}.js`; mount new routers in `routes.js`.
  - `core/` db (`transaction`, `insertMany`, `migrate` runs `server/db/schema.sql` on every start), errors, `validate` / `requirePassword` / error middleware; `infrastructure/` document text extraction, Gemini client; `config/env.js` validates env.
- `client/src` — React 19 + Vite + TypeScript, Tailwind v4, shadcn/ui (radix, "nova" preset), TanStack Query, React Router.
  - `features/<feature>/{api.ts, components/, pages/}`; pages are default exports lazy-loaded in `app/router.tsx`.
  - `components/ui` = shadcn (add with `npx shadcn@latest add <name>`), `components/common` = app building blocks, `types/api.ts` = API shapes.
- `server/db/schema.sql` — idempotent schema (`CREATE ... IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`); add schema changes here, never destructive ones.
- Deploy: `render.yaml` (API on Render, deploys after CI passes), Neon Postgres, `client/vercel.json` (web on Vercel). See README.

## Conventions

- Server: controllers read `req.valid` (set by `validate({ params, body })`), services throw `HttpError`/`badRequest`/`orNotFound`, repositories hold all SQL and accept an optional `db` for transactions. No try/catch in controllers (Express 5 forwards rejections).
- Client: server data only through a feature's `api.ts` hooks; mutations via `useInvalidatingMutation`; toasts with `sonner`; colors via theme tokens in `index.css` (`brand`, `brand-soft`, `brand-strong`, `brand-ink`, `success*`, `danger*`) — no raw hex in components; import with `@/`.
- Keep the visual style ("warm editorial"): cream background, clay accent `#d97757`, Source Serif 4 headings, Inter body.

## Gotchas

- `pdf-parse` is v2: `new PDFParse({ data }).getText()`, not the old function call.
- Multer gives filenames as latin1; `upload.service.js` re-decodes to UTF-8 (Vietnamese names).
- Older databases lack `ON DELETE CASCADE` on `questions`, so quiz deletion removes questions explicitly.
- Uploads (≤200MB, images ≤20MB) go to a temp file on disk; `upload.service` extracts the text right away (RTF/TXT streamed, embedded RTF images dropped) and stores only `uploaded_files.text_content` (or image bytes in `content`). Both are set to NULL after generation, so reprocessing the same upload fails by design. PDF/DOCX/XLSX are still parsed in memory, so very large ones can exhaust the 512MB free-tier RAM.
- Logs: every request gets an id (`core/logger.js`, AsyncLocalStorage) shown in client error messages as "(mã: …)"; use `log()` not `console.log` so lines carry it. After multer, `restoreRequestContext` re-enters the context.
- Gemini runs in JSON mode (`responseMimeType: application/json`); free-form answers used to break JSON mid-way.
- Avoid regexes like `/[0-9a-f]+$/` on large strings: they retry from every position (quadratic). `documents.js` scans by hand.
- `APP_PASSWORD` (Bearer token) protects every `/api` route except `/health`; empty = disabled locally. The client shows a password dialog on any 401.
- `question_type` is always derived from `correct_answers.length`; never trust it from input.
- Saving a quiz replaces all its questions (new ids each save); their quiz answers cascade away.
- Spaced repetition: `modules/reviews` keeps FSRS state per card (`ts-fsrs`) in `card_reviews` plus a review log; "today" follows `TIME_ZONE` (default Asia/Ho_Chi_Minh) and at most 20 new cards are introduced a day. Client review mode is `/review` and `/review/:deckId`.
- Quiz progress: `modules/quiz-attempts` (mounted under `/quizzes`) stores attempts with their question/option order, grades answers on the server and keeps each question's latest result (used for "Chỉ ôn câu sai"); a reload resumes the open attempt.
- Flashcard generation splits a document into ~12,000-character pieces at line breaks (max 20 per file), runs at most 3 AI calls at once and dedupes words; quiz generation sends one piece of up to 300,000 characters (splitting could separate a question from its answers).
- Flashcard drag-and-drop order in the card manager is local only (not persisted).
- shadcn files were adjusted: larger button/input sizes, `cn` imported from `@/lib/utils`. Re-adding a component with `--overwrite` loses that.
- Quiz study keeps checked answers per question (`features/quizzes/use-quiz-session.ts`); going back must not force re-answering.

## Planned next

1. Merge the two "create from document" flows (deck and quiz).
2. Optional fallback Gemini model when the main one stays overloaded (503).
