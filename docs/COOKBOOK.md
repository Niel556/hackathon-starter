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
