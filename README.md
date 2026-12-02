# Settle

**Photograph a Pakistani utility bill. Find out what it means — and whether you
should worry.**

> Your bills, *explained.*

## The problem

A utility bill lands — LESCO, WAPDA, SNGPL, PTCL, call them what you will. The
number is different from last month, but nobody explains *why*, and nobody helps
you decide what to set aside before the due date arrives. So the amount shows up
as a surprise, people pay it resentfully, and the anxiety isn't "I can't read
the bill" — it's "I don't know what changed, and I don't know if I'll have the
money when it's due."

## The product

Settle is deliberately a **bill-reading and bill-comparison** app, not a budgeting
app.

1. **Photograph it.** A phone photo of any of the four Pakistani providers is
   enough.
2. **Read it.** The bill is turned into structured fields — amount due, due date,
   billing period, units used, unit rate, fixed charges, taxes, arrears — with a
   confidence score attached.
3. **Explain it.** Plain language about what the bill is asking for.
4. **Compare.** Add last month's bill. The "why it changed" section is *arithmetic*
   over stored numbers, so it can never hallucinate.

The last step is the product. Two bills from the same provider unlock the
month-over-month view.

## Screenshot

![The Settle bill card: amount due, set-aside figure, and the comparison](docs/screenshot.png)

## Live demo

- **https://settle-iota-umber.vercel.app**
- Health check: <https://settle-iota-umber.vercel.app/api/health> →
  `{"configured":{"database":true,"ai":true}}`

## How it works

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Tailwind CSS v4** with semantic design tokens (light/dark via
  `prefers-color-scheme`)
- **Postgres** via `postgres.js` (Neon in production, a local podman container in
  dev)
- **Google Gemini** via its OpenAI-compatible endpoint, with model fallbacks and
  per-attempt timeouts
- **Zod** for validation; extraction retries once, then fails loudly

The one design decision worth talking about: **the "why did it change" section is
computed arithmetic, not AI prose.** Every number it shows was summed out of the
stored columns, so nothing on stage can come out wrong.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional — fill in DATABASE_URL + AI key to use the full flow
npm run dev
```

Then start the local database and create the tables once:

```bash
podman start settle-pg
node scripts/apply-schema.mjs   # reads DATABASE_URL
npm run dev                     # http://localhost:3000
```

Verify the deployment shape before judging:

```bash
curl -s localhost:3000/api/health | jq
```

## Commands

```bash
npm run dev        # development server
npm run typecheck  # next typegen && tsc --noEmit
npm run lint       # eslint
npm run build      # production build
npm run check      # all three — the definition of done
```

## What's deliberately out of scope

- Income / expense tracking and category budgets
- Bank integration, payment processing, autopay
- Multi-user accounts and sharing

## What's next

- Record the 60–90 s demo video (see `docs/DEMO.md`)
- Verify accuracy against the user's real bills
- Remove the three synthetic sample bills before submission
