# Hackathon Starter

A deployable Next.js launchpad for a 6-day hackathon. The point is that on day
one, **nothing is left to set up** — only the product.

- **Next.js 16** (App Router, Turbopack) + React 19 + TypeScript
- **Tailwind CSS v4**, hand-written UI primitives in `src/components/ui`
- **Postgres** via `postgres.js`, pooled and hot-reload safe
- **AI** via any OpenAI-compatible endpoint, streamed token by token
- **CI** that runs typecheck + lint + build on every push

Everything is optional: with no `.env.local` the app still boots and tells you
what is unconfigured instead of crashing.

## Quickstart

```bash
npm install
cp .env.example .env.local   # optional, fill in what you need
npm run dev                  # http://localhost:3000
```

Check what's wired:

```bash
curl -s localhost:3000/api/health | jq
```

## What's inside

| Route | What it demonstrates |
|---|---|
| `/` | Status page: which services are configured |
| `/dashboard` | **The vertical slice** — read + form + Server Action + revalidation |
| `/ai-demo` | Streaming completion, client to server to provider |
| `/api/health` | Deploy smoke test |
| `/api/ai` | Streaming AI endpoint |

Copy `/dashboard` for every new feature. That shape — schema → `lib` → action →
page — is the entire app.

## Commands

```bash
npm run dev        # development server
npm run typecheck  # next typegen && tsc --noEmit
npm run lint
npm run build
npm run check      # all three — the definition of done
```

## Docs

- **[docs/PREP.md](docs/PREP.md)** — what to do in the 24 days before the theme drops
- **[docs/SPEC.md](docs/SPEC.md)** — one-page spec template; fill it before coding
- **[docs/DEMO.md](docs/DEMO.md)** — the 3-minute demo script and failure plan
- **[docs/COOKBOOK.md](docs/COOKBOOK.md)** — database, auth, deploy, common errors
- **[AGENTS.md](AGENTS.md)** — the contract for AI assistants working in this repo

## Deliberate choices

- `cacheComponents` is **off**. It is the Next 16 default and it is excellent,
  but it demands `'use cache'`/Suspense discipline that costs more than it saves
  over six days. Turn it on after the app works.
- No component library. Three primitives beat a 40-component dependency when a
  judge is watching a live demo.
- `prepare: false` on the Postgres client, because pooled connection strings
  from Supabase and Neon break without it.

## Deploy

Import the repo in Vercel, add the same env vars, deploy. Then hit
`/api/health` on the deployed URL and open the site on your phone over mobile
data — that is the network a judge may use.
