# Cookbook

Recipes you will actually need. Each one is short on purpose.

## 1. Database, in about five minutes

**Supabase** (also gives you auth + file storage):

1. Create a project at supabase.com. Wait for provisioning.
2. Project Settings → Database → **Connection string** → *Connection pooling*.
   Copy the URI (port `6543`) and replace `[YOUR-PASSWORD]`.
3. Put it in `.env.local`: `DATABASE_URL=postgresql://...`
4. Paste `db/schema.sql` into the SQL editor and run it.

**Neon** (Postgres only, scales to zero): create a project, copy the **pooled**
connection string, same steps 3–4.

Verify:

```bash
npm run dev
curl -s localhost:3000/api/health | jq
```

You want `"database": true`.

> `src/lib/db.ts` already sets `prepare: false`, which is required by
> transaction-mode poolers. Don't remove it.

## 2. Clone the vertical slice for a new feature

The `notes` feature is the shape of every feature. To add, say, `items`:

1. **Schema** — append to `db/schema.sql`, run it.
2. **Data layer** — `src/lib/items.ts`, copying `src/lib/notes.ts`.
3. **Action** — `src/app/<route>/actions.ts`, copying the Zod validation and
   the `{ ok, message }` return shape.
4. **Page** — server component that calls the data layer.
5. **Client form** — only if you need interactivity (`useActionState`).
6. `npm run check`.

Keep data access out of the page. The moment you need the same query from a
route handler or a cron job, inline queries become a rewrite.

## 3. Gate a page behind login (Supabase Auth)

```bash
npm install @supabase/supabase-js @supabase/ssr
```

Add to `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

Create a server client (`src/lib/supabase/server.ts`) using
`createServerClient` from `@supabase/ssr` with the Next `cookies()` store, then
protect a route at the top of its Server Component:

```ts
const supabase = await createServerClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) redirect("/login");
```

And **inside every Server Action** that mutates user data:

```ts
if (!user) return { ok: false, message: "Sign in first." };
```

> API surface for `@supabase/ssr` changes between minor versions. When you
> install it, read the installed README before copying a snippet from a blog —
> the cookie API (`getAll`/`setAll`) is the part that breaks.

The service-role key bypasses all security policies. It belongs in server code
only, never in a `NEXT_PUBLIC_*` variable.

## 4. Redirect unauthenticated users globally

Next 16 renamed Middleware to **Proxy**. Create `src/proxy.ts`:

```ts
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const signedIn = request.cookies.has("session");
  if (!signedIn && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*"] };
```

Proxy is an *optimistic* check — for speed and UX only. Real authorization
belongs in the page and in every action. Never trust the proxy alone.

## 5. Deploy

Vercel: import the GitHub repo, add the same environment variables, deploy.
Every push to `main` redeploys.

After deploying, always check:

```bash
curl -s https://your-app.vercel.app/api/health | jq
```

Then open the site **on your phone, on mobile data** — not the venue Wi-Fi.
That is the network the judge may use.

## 6. Common errors, ranked by how much time they cost

| Symptom | Cause |
|---|---|
| Data works locally, stale in production | Page was prerendered. Add `export const dynamic = "force-dynamic"` |
| `Cannot find name 'LayoutProps'` | Run `next typegen` first (already in `npm run typecheck`) |
| DB works then hangs after a few reloads | Too many pools. Reuse `getDb()`, don't call `postgres()` per request |
| `password authentication failed` | Pooler URI still has `[YOUR-PASSWORD]` or unescaped special characters |
| Env var `undefined` in browser | Missing `NEXT_PUBLIC_` prefix, or read dynamically instead of literally |
| `params` is a Promise | Next 15+: `const { id } = await params` |
| Action silently does nothing | It threw and you swallowed it. Log the error, return `{ ok: false }` |
| Build passes, deploy fails | Env vars missing in the Vercel dashboard — build uses them at prerender time |

## 7. Local Postgres in 30 seconds (no account)

If podman or docker is available, skip the signup while you develop:

```bash
podman run -d --name settle-pg \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=settle \
  -p 5433:5432 docker.io/library/postgres:17-alpine

podman exec -i settle-pg psql -U postgres -d settle < db/schema.sql
```

Then `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/settle`.

Reset between demos: `podman exec settle-pg psql -U postgres -d settle -c "truncate bills restart identity cascade;"`

Keep the hosted database for the deployed app — a container is not a deploy target.

## 8. Model fallbacks (why uploads survive a 503)

Providers 503 under load routinely, and individual Gemini models get retired
without much warning (`gemini-2.5-flash` is gone for new keys). Two defences:

```
AI_MODEL=gemini-3.6-flash
AI_MODEL_FALLBACKS=gemini-3.5-flash,gemini-3.8-flash
```

`src/lib/ai.ts` tries each in order on 429/5xx and only gives up when the list
is exhausted. Verify what your key actually has:

```bash
node scripts/list-models.mjs
```

Test extraction without touching the database:

```bash
npm run dev
node scripts/try-extract.mjs samples/lesco-nov-2026.png
```

That prints parsed fields, the raw model text, latency and attempt count — the
fastest loop for tuning the prompt.

## 9. Deploy to Vercel (one command, database included)

Vercel can provision the database for you — no separate Supabase account:

```bash
npx vercel login
npx vercel link --yes --project settle
npx vercel integration add neon --name settle-db --billing-plan free_v3 \
  -e production -e preview
npx vercel env add OPENAI_API_KEY production
npx vercel env add OPENAI_BASE_URL production
npx vercel env add AI_MODEL production
npx vercel env add AI_MODEL_FALLBACKS production
DATABASE_URL="<pulled value>" node scripts/apply-schema.mjs
npx vercel --prod
```

Then verify **on the deployed URL**, not locally:

```bash
curl -s https://your-app.vercel.app/api/health | jq
```

`"database": true, "ai": true` or you are not done.

Gotchas that cost real time:

- The Neon billing plan id is `free_v3`, not `free`.
- Marketplace terms must be accepted in the browser once
  (`integration_terms_acceptance_required`).
- `vercel link` rewrites `.env.local` — it preserves your keys, but check.
- Integration env vars are marked **sensitive**, so `vercel env pull` returns
  `[SENSITIVE]` placeholders. Variables you add yourself can be pulled.
