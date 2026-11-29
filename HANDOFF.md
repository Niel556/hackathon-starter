# Settle — AI handoff

> **Paste this entire file into a new AI session.** It is written to be
> self-contained: what the product is, what exists, what was decided, what is
> broken, and how to verify a change. Read it before touching code.
>
> Last updated: 29 November 2026 · commit `6ea33f8`

---

## 0. First five minutes in a new session

1. Read this file, then `AGENTS.md` (working agreement) and `docs/SPEC.md`.
2. Run `npm run check` to confirm the baseline is green.
3. Start the stack:
   ```bash
   podman start settle-pg          # local Postgres on :5433
   npm run dev                     # http://localhost:3000
   ```
4. Do not change the extraction contract, the domain rules in §7, or the
   deployment setup without a reason you can explain to a beginner.

The user is a **beginner with no coding experience**. Explain what you are doing
in plain language, do the work for them, and keep changes small and reversible.

---

## 1. What the product is

**Settle** — photograph a Pakistani utility bill (LESCO, WAPDA, SNGPL, PTCL),
get it explained in plain language, see **why it changed versus last month**, and
learn **how much to set aside each week** before the due date.

Built for a 6-day hackathon (theme: *re-imagine everyday life*, announced
25 Nov 2026). Submission is due around **1 December 2026**.

The differentiator is **the comparison between two bills**, not single-bill OCR.
Every number in the "why it changed" section is arithmetic over stored columns —
never model prose. That is deliberate: it cannot hallucinate on stage.

Deliberately cut to avoid scope creep: income tracking, budget categories, bank
integration, multi-user accounts, auth.

---

## 2. Where it lives

| Thing | Value |
|---|---|
| Production | https://settle-iota-umber.vercel.app |
| GitHub | `Niel556/hackathon-starter` (private) |
| Local repo | `/home/wasil/hackathon-starter` |
| Vercel project | `settle` (`prj_1MCU4xcLY1dNPxZVqzyXjjawi5rG`, team `neils-atonoma`) |
| Database | Neon, resource `settle-db`, plan id `free_v3` |
| AI | Google Gemini via its OpenAI-compatible endpoint |

**Secrets are never in this file.**
They live in `.env.local` (gitignored) and in Vercel environment variables:
`DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `AI_MODEL`,
`AI_MODEL_FALLBACKS`.

The Gemini key was pasted into a chat once during setup — **rotate it** at
https://aistudio.google.com/apikey before the repo is ever made public.

Health check: `GET /api/health` must report
`{"configured":{"database":true,"ai":true}}`.

---

## 3. Stack and commands

- Next.js **16.4.6** (App Router, Turbopack) + React **19.3** + TypeScript `strict`
- Tailwind CSS **v4** (CSS-first config in `src/app/globals.css`; no config file)
- Postgres via `postgres` (postgres.js)
- Zod **4** for validation
- `lucide-react` for icons
- No component library; `src/components/ui/*` are hand-written primitives

```bash
npm run dev        # local server on :3000
npm run typecheck  # next typegen && tsc --noEmit
npm run lint       # eslint
npm run build      # production build
npm run check      # typecheck + lint + build  ← definition of done
```

Never report work as finished without `npm run check`. CI (GitHub Actions) runs
the same command on every push.

---

## 4. Repo map

```
src/app/
  page.tsx                     landing page (marketing, mock bill card)
  overview/page.tsx            monthly totals, usage, month-over-month change
  bills/page.tsx               bill list + upload dropzone
  bills/upload-form.tsx        client: compress photo, POST, progress, errors
  bills/[id]/page.tsx          the bill card: owe, set aside, insights, charges
  bills/[id]/loading.tsx       skeleton
  bills/[id]/not-found.tsx     "that bill isn't here"
  bills/loading.tsx            skeleton
  overview/loading.tsx         skeleton
  api/bills/route.ts           POST image -> extract -> store -> { id }
  api/bills/[id]/image/route.ts  streams the stored original back
  api/health/route.ts          deploy smoke test
  api/ai/route.ts, ai-demo/    starter demo — unrelated to the product
  dashboard/                   starter leftovers (notes) — safe to delete

src/lib/
  env.ts                       all env access; `configured` flags
  db.ts                        lazy postgres client (null when unconfigured)
  ai.ts                        OpenAI-compatible client, model fallbacks, timeouts
  bills/types.ts               Extraction / Bill contracts
  bills/schema.ts              loose Zod shape for model output
  bills/normalize.ts           string/number/date/provider coercion
  bills/extract.ts             the domain prompt + validate + one retry
  bills/insights.ts            summary, comparison, weekly set-aside, money fmt
  bills/monthly.ts             bills grouped by month: totals, usage, % change
  bills/repo.ts                SQL; converts numeric strings back to numbers

src/components/
  site-header.tsx              shared sticky header + nav
  provider-badge.tsx           provider chip with colour dot
  ui/button.tsx                button primitive (accent tokens)

db/schema.sql                  bills, bill_lines (notes is starter leftover)
scripts/apply-schema.mjs       run schema.sql without psql
scripts/try-extract.mjs        run one image through the extractor locally
scripts/list-models.mjs        which model ids the key actually has
samples/lesco-{sep,oct,nov}-2026.png   synthetic test bills
docs/                          SPEC, BEGINNER, COOKBOOK, PREP, DEMO
```

---

## 5. Data model (`db/schema.sql`)

`bills` — one row per uploaded bill:

- `provider`, `currency` (default `PKR`), `consumer_number`
- `amount_due`, `amount_after_due_date`
- `issue_date`, `due_date`, `period_start`, `period_end` (dates)
- `units_consumed`, `units_label`, `unit_rate`, `fixed_charges`, `taxes`, `arrears`
- `confidence` (0–1), `needs_review` (true when confidence < 0.6)
- `image_mime`, `image_data` (base64 text — kept in the row so a deploy never
  loses demo material; fine for dozens of bills)
- `raw_extraction` (jsonb), `created_at`

`bill_lines` — itemised charges: `bill_id`, `position`, `label`, `amount`,
`category` (`usage | rate | tax | fee | arrears | other`).

`notes` — leftover from the starter. Unused by the product.

Postgres returns `numeric` as a **string**. `repo.ts` converts every number
before it leaves the module. Do not skip this: string arithmetic renders
`"12345.00"` and silently concatenates.

---

## 6. Request flow

1. User picks/drops a photo → `upload-form.tsx` downscales to ≤1600 px, JPEG 0.82
   (~300 KB), aborts after 90 s.
2. `POST /api/bills` with `{ image: dataUrl }`.
3. `extract.ts` sends the image + domain prompt to the AI, parses the JSON,
   validates with Zod, normalises strings/dates, retries **once** with the
   validation error, then fails loudly with **422** (carrying `rawText`).
4. `repo.insertBill` stores the bill + lines in one transaction.
5. UI redirects to `/bills/{id}`.

Missing field → `null` → rendered as "—". **Never invent a number.**

---

## 7. Domain rules — do not regress

- Amounts arrive like `"Rs. 12,345"`; `normalize.ts` strips to a number.
- Pakistani bills print dates **DD/MM/YYYY**; convert to ISO, assume day-first.
- "Amount payable within due date" → `amount_due`;
  "after due date" → `amount_after_due_date`.
- Arrears are separate unless the bill added them into the total.
- Billing month without explicit dates → first/last day of that month.
- `units_consumed`: kWh for electricity, MMBTU/HM3 for gas; keep the printed
  unit string in `units_label`.
- `taxes` = GST + income tax + electricity duty + TV fee + withholding.
- Confidence < 0.6 shows a "Check against the original" badge.
- The comparison section is arithmetic, not generated prose.
- Usage is never summed across utilities: kWh and GB/MMBTU are not comparable.
  Each utility is compared on its own.

---

## 8. AI provider — what actually works

- Endpoint: `https://generativelanguage.googleapis.com/v1beta/openai/`
- Primary model: **`gemini-3.5-flash-lite`**
- Fallbacks: `gemini-3.1-flash-lite,gemini-4-hydrogen,gemini-3.6-flash`
- `ai.ts` tries each model, **20 s per attempt**, two passes with a 1.2 s pause.
  A hung connection previously held a request open until Vercel's 300 s limit and
  killed every upload. Do not remove the timeout.
- Full `flash` models (3.6/3.7/3.8) **hang or 503** under load; `lite` models
  answer in under a second and extracted the sample bills identically.
- Model availability churns. Check with `node scripts/list-models.mjs`.
- `gemini-2.5-flash` is retired.

Extraction settings: `maxTokens: 4096`, `reasoningEffort: "low"`, temperature 0.2.
Route budget: `maxDuration = 60` on `POST /api/bills`.

---

## 9. Design system

All colours are semantic tokens in `src/app/globals.css`; dark mode flips them via
`prefers-color-scheme`. Use the tokens, not raw `zinc-*` / `blue-*` classes.

| Token | Use |
|---|---|
| `bg-background` | page background |
| `bg-surface` | cards |
| `border-line` | borders and dividers |
| `text-muted` | secondary text |
| `bg-accent` / `text-accent` / `bg-accent-soft` | brand (emerald) |
| `text-on-accent` | text on the accent colour |
| `text-warn` / `bg-warn-soft` | due soon, increases |
| `text-danger` / `bg-danger-soft` | overdue, errors |

Layout: `max-w-4xl`, `px-5`, cards `rounded-2xl border border-line bg-surface`.
Phone-first: check at 390 px width. The header is sticky; the month chips scroll
horizontally.

---

## 10. Current data in production

| id | provider | amount | period | source |
|---|---|---|---|---|
| 1 | LESCO | 14,900 | Sep 2026 | **synthetic test bill (A. KHAN)** |
| 2 | LESCO | 18,452 | Oct 2026 | **synthetic test bill** |
| 3 | LESCO | 21,300 | Nov 2026 | **synthetic test bill** |
| 4 | PTCL | 5,830 | Jan 2024 | user's real bill |
| 5 | LESCO | 7,034 | Jan 2024 | user's real bill |

Consequences:

- `/overview` opens on the month with the most bills → **January 2024**
  (total Rs 12,864 across 2 utilities). This is correct behaviour, not a bug.
- There is no December 2023 bill, so no month-over-month comparison appears.
- The synthetic bills should be deleted before judging, **with the user's
  approval**. They are rows 1–3.

The January 2024 dates may be a misread of recent photos. The user was asked to
check `/bills/4` and `/bills/5` against the paper. If they are wrong, fix the
prompt in `extract.ts` (date rules) rather than patching rows.

Local dev database: podman container `settle-pg`, port 5433,
`postgresql://postgres:postgres@127.0.0.1:5433/settle`. It also contains a
`PESCO` bill from earlier testing.

---

## 11. Done / next

**Done**

- Extraction pipeline verified end-to-end on synthetic LESCO bills
- Deployed publicly with a hosted Postgres; health check green
- Upload → store → render verified in production
- Per-bill explanation, comparison, weekly set-aside
- `/overview`: monthly totals across utilities, per-utility usage and change,
  month selector, bar chart, all-time total
- Full design pass: shared header, one palette, landing, list, bill card,
  overview, upload dropzone, loading skeletons, not-found page
- CI green

**Next, in priority order**

1. **Demo video (60–90 s)** — the thing judges actually watch. `docs/DEMO.md`
   has a script; rewrite it around the current UI.
2. **Root `README.md` for judges** — problem, screenshot, how it works, how to
   run, what is next. Does not exist yet.
3. **Verify real-bill accuracy** — the user still needs to upload 2–3 real bills
   and report what is wrong.
4. **Delete the three synthetic bills** (rows 1–3) before submission, with the
   user's approval.
5. Optional: connect GitHub to Vercel for push-to-deploy (currently manual).
6. Optional: delete `dashboard/`, `ai-demo/`, `api/ai`, `notes` table.

---

## 12. Environment gotchas that cost real time

- **Pushes do not deploy.** GitHub was never connected to the Vercel project
  (the app lacks access to the private repo). Deploy manually:
  ```bash
  npx vercel@latest --prod --yes
  ```
- `vercel env pull` returns `[SENSITIVE]` for the four AI variables. They can be
  set but not read back. `DATABASE_URL` is readable.
- The Neon billing plan id is **`free_v3`**, not `free`.
- Integration marketplace terms must be accepted in the browser once
  (`integration_terms_acceptance_required`).
- `vercel link` rewrites `.env.local`; check `DATABASE_URL` afterwards.
- The workspace can be suspended between sessions: restart with
  `podman start settle-pg`, then `npm run dev`.
- Killing the dev server: use `pkill -f "[n]ext dev"`, **not**
  `pkill -f "next dev"` (the latter matches the invoking shell).
- If CSS tokens look stale after editing `globals.css`, stop the dev server,
  `rm -rf .next`, and restart.
- Vercel region is `bom1` (Mumbai). Good latency for Pakistan.
- The bill photo is stored as base64 in the row; the image route streams it back.

---

## 13. Definition of done for any change

1. `npm run check` exits 0.
2. The affected page returns 200 locally **and** renders correct content
   (not just "no error").
3. Check it at 390 px width and in light + dark mode.
4. For UI work, take a screenshot and actually look at it. A passing build once
   shipped an invisible chart because percentage heights collapsed inside an
   auto-height flex column.
5. Commit with a message explaining **why**, push, then deploy:
   `npx vercel@latest --prod --yes`.
6. Verify on the public URL, not only locally.

---

## 14. Short prompt version

If the new session needs a one-paragraph brief instead of the whole file:

> Continue work on **Settle**, a Next.js 16 app at `/home/wasil/hackathon-starter`
> (live at https://settle-iota-umber.vercel.app). It reads Pakistani utility
> bills from a photo with Gemini (`gemini-3.5-flash-lite` via the OpenAI-compatible
> endpoint), explains them, compares against the previous bill, and shows a
> monthly overview. Postgres is Neon in production and a podman container on
> :5433 locally. The user is a beginner: explain plainly and do the work.
> Read `HANDOFF.md`, `AGENTS.md`, and `docs/SPEC.md` first. Run `npm run check`
> before and after changes. Deploy with `npx vercel@latest --prod --yes`
> (pushes do not auto-deploy). Never invent bill numbers; missing data is `null`.
