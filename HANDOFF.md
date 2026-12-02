# Settle — AI handoff (complete · updated 29 November 2026)

> **Paste this entire file into a new AI session.** It is written to be
> self-contained: what the product is, what exists, what was decided, what is
> broken, and how to verify a change. Read it before touching code.

---

## 0. First five minutes in a new session

1. Read this file, then `AGENTS.md` (working agreement) and `docs/SPEC.md`.
2. Run `npm run check` to confirm the baseline is green.
3. Start the stack:
   ```bash
   podman start settle-pg          # local Postgres on :5433
   npm run dev                     # http://localhost:3000
   ```
   Live production: **https://settle-iota-umber.vercel.app** · health: `GET /api/health` → `{"configured":{"database":true,"ai":true}}`
4. Do not change the extraction contract, the domain rules in §7, or the deployment setup without a reason you can explain to a beginner.

The user is a **beginner with no coding experience**. Explain what you are doing in
plain language, do the work for them, and keep changes small and reversible.

---

## 1. What the product is

**Settle** — photograph a Pakistani utility bill (LESCO, WAPDA, SNGPL, PTCL), get it
explained in plain language, see **why it changed versus last month**, and learn
**how much to set aside each week** before the due date.

The differentiator is the comparison between two bills. Every number in the "why it
changed" section is arithmetic over stored columns — never model prose.

## 2. Where it lives

| Thing | Value |
|---|---|
| Production | https://settle-iota-umber.vercel.app |
| GitHub | `Niel556/hackathon-starter` (private) |
| Local repo | `/home/wasil/hackathon-starter` |
| Vercel project | `settle` (`prj_1MCU4xcLY1dNPxZVqzyXjjawi5rG`, team `neils-atonoma`) |
| Database | Neon, resource `settle-db`, plan `free_v3` |
| AI | Google Gemini via OpenAI-compatible endpoint |

Secrets live in `.env.local` and Vercel env vars — never in this file.

## 3. Stack and commands

- Next.js **16.4.6** (App Router, Turbopack) + React 19.3 + TypeScript `strict`
- Tailwind CSS **v4** (CSS-first config in `src/app/globals.css`; no config file)
- Postgres via `postgres` (postgres.js)
- Zod **4** for validation
- `lucide-react` for icons
- No component library; components are hand-written

```bash
npm run dev        # local server on :3000
npm run typecheck  # next typegen && tsc --noEmit
npm run lint       # eslint
npm run build      # production build
npm run check      # typecheck + lint + build  ← definition of done
```

Never report work as finished without `npm run check`.

> **Next.js 16 gotcha (from AGENTS.md):** read `node_modules/next/dist/docs/` before
> writing code; `middleware.ts` is now `proxy.ts` exporting `proxy()`; route types
> are generated (run `next typegen` via typecheck); `cacheComponents` is off.

## 4. Repo map (current)

```
src/app/
  page.tsx                     landing (hero, mock bill card, steps, CTA)
  overview/page.tsx            monthly totals, usage, MoM change, chart, all-time
  bills/page.tsx               list + upload dropzone; upload-form.tsx client
  bills/[id]/page.tsx          bill card: owe, set aside, insights, charges, original
  bills/[id]/loading.tsx       skeleton
  bills/[id]/not-found.tsx     "that bill isn't here"
  bills/loading.tsx            skeleton
  overview/loading.tsx         skeleton
  api/bills/route.ts           POST image -> extract -> store -> { id }
  api/bills/[id]/image/route.ts streams stored original
  api/health/route.ts          deploy smoke test
src/lib/
  env.ts, db.ts, ai.ts
  bills/{types,schema,normalize,extract,insights,monthly,repo}.ts
src/components/
  site-header.tsx              wordmark + nav + Add-a-bill + ThemeToggle
  provider-badge.tsx           provider chip
  theme-toggle.tsx             manual dark/light toggle (state-free, CSS icons)
db/schema.sql, scripts/, samples/, docs/
```

## 5. Data model

`bills` (one row per uploaded bill) and `bill_lines` (itemised charges, category
`usage|rate|tax|fee|arrears|other`). Postgres returns `numeric` as a **string** —
`repo.ts` converts back to numbers before use.

## 6. Request flow

1. Pick/drop photo → `upload-form.tsx` downscales to ≤1600 px, JPEG 0.82, aborts after 90 s.
2. `POST /api/bills` with `{ image: dataUrl }`.
3. `extract.ts`: domain prompt → Zod validate → normalise → retry once → fail loudly 422.
4. Store bill + lines in one transaction.
5. Redirect to `/bills/{id}`.

## 7. Domain rules (do not regress)

- Never invent a number. Missing field → `null` → rendered as "—".
- Amounts like `"Rs. 12,345"` → number. Dates DD/MM/YYYY → ISO, day-first.
- "Amount payable within due date" → `amount_due`; after due date → `amount_after_due_date`.
- Arrears separate unless added into total. Billing month w/o dates → first/last day.
- Usage units: kWh (electricity), MMBTU/HM3 (gas) — never sum across utilities.
- Confidence < 0.6 → "Check against the original" badge.
- "Why it changed" is arithmetic, not prose.

## 8. AI provider

- Endpoint: `https://generativelanguage.googleapis.com/v1beta/openai/`
- Primary: `gemini-3.5-flash-lite`; fallbacks: `gemini-3.1-flash-lite,gemini-4-hydrogen,gemini-3.6-flash`
- 20 s per attempt, two passes with 1.2 s pause; never remove the timeout.
- Extraction: `maxTokens: 4096`, `reasoningEffort: "low"`, temperature 0.2; `maxDuration = 60`.

## 9. Design system (current, from design pass)

- Tokens in `src/app/globals.css` (`--background`, `--surface`, `--foreground`, `--muted`,
  `--line`, `--accent`, `--on-accent`, `--accent-soft`, `--warn*`, `--danger*`, `--rule`).
- Light: paper `#f4f1e8`, ink `#1b1a16`. Dark: `#12110e` / `#1a1915`.
- Fonts: Geist sans + Geist Mono; **serif display** via `--font-display` (`font-display`).
- Accent = deep green ink `#14603f`; warn amber; danger red (stamp red).
- Layout: `max-w-4xl`, `px-5`, cards = hard 1px border + `bg-surface` + **no radius/shadow**
  (was soft `rounded-2xl` + shadow). Pills/badges are now square-ish mono stamps.
- Hero uses `.paper-rules` (ruled paper) instead of radial glow; mock bill has "READ" stamp.
- Charges table uses dotted leader (`.leader-rule`).
- Dark mode driven by `data-theme` on `<html>` (set by ThemeToggle, persisted in
  `localStorage["settle-theme"]`); CSS `@media (prefers-color-scheme: dark)` is the
  default when no explicit choice. **No inline pre-paint script** (it caused a hydration
  error — removed; keep it that way).

## 10. Current data

- Local DB (`podman settle-pg`, :5433): **EMPTY** — `bills` table has 0 rows (cleared in this session).
- Production Neon: last known to still hold the old bills (not cleared from here).

## 11. Done / next (current priorities)

**Done in earlier sessions:** design pass; dark/light toggle + CSS icons; hydration-error fix;
empty states verified; `npm run check` green; deploy to Vercel completed and verified live.

**Done in this session:** removed the unused starter slice (`dashboard/`, `ai-demo/`,
`api/ai/`, `lib/notes.ts`, `components/ui/*`, the `notes` table, and the stale
`COOKBOOK.md`/`PREP.md`). The dev-only `/api/dev/extract` tuning endpoint stays —
it is 404 in production. `npm run check` green, pushed, deployed, and verified on
production (`/`, `/bills`, `/overview` 200; removed routes 404).

**Next, in priority order:**
1. Demo video (60–90 s) — `docs/DEMO.md` rewritten, ready to record.
2. Verify real-bill accuracy — user uploads 2–3 real bills.
3. Delete the 3 synthetic bills from **production** (local already done).
4. Optional: GitHub → Vercel push-to-deploy; push the pending commits and redeploy.

## 12. Environment gotchas (recap)

- Pushes do not deploy. Deploy: `npx vercel@latest --prod --yes`.
- Vercel deploy currently **succeeded** (after team-access issue resolved? — user ran it).
- `vercel env pull` returns `[SENSITIVE]` for AI vars; `DATABASE_URL` readable.
- Neon plan id is `free_v3`.
- Dev server kill: `pkill -f "[n]ext dev"` (not `"next dev"`).
- **Never run `npm run build` (or `npm run check`) while the dev server is running** — it clobbers `.next` and the dev server serves stale/broken output. Stop dev first, then build/check.
- CSS tokens stale after editing `globals.css` → stop dev, `rm -rf .next`, restart.

## 13. Definition of done for any change

1. `npm run check` exits 0.
2. Affected page returns 200 locally and renders correct content.
3. Check at 390 px width and in light + dark mode.
4. For UI work, take a screenshot and actually look at it.
5. Commit with a message explaining **why**, push, deploy, verify on the public URL.

## 14. Short prompt version

> Continue work on **Settle**, a Next.js 16 app at `/home/wasil/hackathon-starter`
> (live at **https://settle-iota-umber.vercel.app**). It reads Pakistani utility bills
> from a photo with Gemini, explains them, compares against the previous bill, and
> shows a monthly overview. Postgres is Neon in production and a podman container on
> :5433 locally (now **empty**). The user is a beginner: explain plainly and do the work.
> Design pass done (printed-bill/ledger look + dark/light toggle). Run `npm run check`.
> Read `HANDOFF.md`, `AGENTS.md`, and `docs/SPEC.md` first.
> Deploy with `npx vercel@latest --prod --yes` (pushes do not auto-deploy).
> Never invent bill numbers; missing data is `null`.
