<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Hackathon Starter — working agreement

Read this before touching anything. It is the difference between a productive
session and thirty minutes of rediscovering the project.

## What this is

A deployable Next.js launchpad for a 6-day hackathon. Auth, database, and AI are
**not** wired to real accounts yet — placeholders degrade gracefully so the app
always boots. The product itself is built during the event; this repo is the
scaffolding that should already be boring and working.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript (`strict: true`)
- Tailwind CSS v4 (CSS-first config in `src/app/globals.css`, no tailwind.config)
- Postgres via `postgres` (postgres.js) — `src/lib/db.ts`
- Zod for input validation
- No component library yet; `src/components/ui/*` are hand-written primitives

## Commands — the only ones that count

```bash
npm run dev        # local server on :3000
npm run typecheck  # next typegen && tsc --noEmit
npm run lint       # eslint
npm run build      # production build
npm run check      # typecheck + lint + build (definition of done)
```

Never report work as finished without running `npm run check`.

## Layout

```
src/app/                  routes (App Router)
  page.tsx                landing / status
  dashboard/              vertical slice: read + form + server action
  ai-demo/                streaming AI client
  api/health/route.ts     deploy smoke test
  api/ai/route.ts         streaming completion endpoint
src/components/ui/        design primitives (Button, Card, Input)
src/lib/env.ts            all env reads live here
src/lib/db.ts             pooled Postgres client, null when unconfigured
src/lib/ai.ts             OpenAI-compatible streaming wrapper
db/schema.sql             schema; run against a fresh database
docs/                     SPEC, DEMO, PREP, COOKBOOK
```

## Conventions

1. **Server Components by default.** Add `"use client"` only for state, effects,
   event handlers, or browser APIs — and push it to the smallest leaf possible.
2. **Server Actions validate with Zod and check authorization themselves.**
   They are public POST endpoints. See `src/app/dashboard/actions.ts`.
3. **Data access lives in `src/lib/*.ts`,** not inline in pages, so the same
   function works from components, actions, and route handlers.
4. **All env access goes through `src/lib/env.ts`.** Never read `process.env`
   scattered through the app, and never send a secret to a Client Component.
5. **Pages that read the database per-request need `export const dynamic =
   "force-dynamic"`,** or Next prerenders them at build time and data looks
   frozen in production while working in dev.
6. **Errors are values in actions** (`{ ok, message }`), not thrown exceptions,
   so the UI can show them.

## Next.js 16 specifics (verified against bundled docs, not memory)

- `middleware.ts` is **`proxy.ts`**, exporting `proxy()` — see
  `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`.
- `cacheComponents` is deliberately **off** in `next.config.ts`. It requires
  `'use cache'`/Suspense discipline. Don't enable it mid-hackathon.
  `partialPrefetching` only works when `cacheComponents` is on.
- Route types (`LayoutProps`, `PageProps`) are generated. Run
  `next typegen` before `tsc` — that is why `typecheck` calls it.
- When unsure about an API, read `node_modules/next/dist/docs/`. It matches the
  installed version; your training data may not.

## Guardrails

- **Never** `git push --force` to a shared branch or rewrite pushed history.
- **Never** commit `.env.local` or paste secrets into source, logs, or chat.
- **Don't** add a dependency without saying why — install cost is real on a
  deadline.
- **Don't** refactor broadly while a feature is half-built. Small diffs.
- If a task needs a paid service or a dashboard click, stop and say so instead
  of stubbing a fake integration that will fail on stage.

## If something breaks

1. Read the actual error, not a guess.
2. `npm run typecheck` → `npm run lint` → `npm run build`, in that order.
3. `git log --oneline -10` and `git diff` before blaming the framework.
