# Prep plan — theme drops 25 Nov

You cannot design for an unknown theme. You *can* eliminate everything that is
the same regardless of theme. That is what the next three weeks are for.

## The rule

> Every hour spent on setup during the event is an hour not spent on the demo.

## Week 1 — make the loop boring (Nov 1–7)

Goal: you can go from "idea" to "deployed URL" without thinking.

- [ ] `npm install && npm run dev`, open http://localhost:3000
- [ ] Create a Postgres database, set `DATABASE_URL`, run `db/schema.sql`
- [ ] Add a note on `/dashboard` — confirm it persists after a refresh
- [ ] Deploy to Vercel. Confirm `/api/health` reports `database: true`
- [ ] Make one bad change, watch CI fail, fix it. You want to have seen red once
      before it matters.
- [ ] Add a second table end-to-end by copying the `notes` slice (schema → `lib`
      → action → page). Time yourself.

## Week 2 — the 80% every project needs (Nov 8–14)

- [ ] Add login (Supabase Auth — see `COOKBOOK.md`). Gate `/dashboard` behind it.
- [ ] Add one AI call that streams. Confirm it works from the deployed URL, not
      just localhost.
- [ ] Add file upload or image display if your likely theme needs it.
- [ ] Write a `.env.example` entry for every key you actually used.

## Week 3 — speed drill (Nov 15–21)

- [ ] Pick a fake theme. Build a small app in **one sitting** with this template
      as the base. Target: 4 hours from `git clone` to deployed.
- [ ] Note every step that cost you more than 10 minutes. Fix those steps here.
- [ ] Create accounts **before** the event: Vercel, Supabase or Neon, one LLM
      provider with credit loaded. Never burn hackathon hours on signup, email
      verification, or a card decline.

## Nov 22–24 — do not build

- [ ] Rest. You are competing against your own energy for six days.
- [ ] Pre-write the README skeleton and slide deck (blank slides with titles).
- [ ] Test your screen recording setup: mic level, 1080p, no notifications.
- [ ] Prepare the repo: this template pushed to GitHub, CI green, deployed.

## 25 Nov — theme drops

First 2 hours only, no code:

1. Read the theme and the judging rubric twice. Write the rubric criteria down.
2. Pick **one** idea that a judge can understand in 15 seconds. Reject anything
   needing explanation.
3. Write `docs/SPEC.md` (one page). If you cannot fill the "demo path" section,
   the idea is wrong.
4. Then start: schema → data layer → one page → deploy. Deploy on day one, even
   if the page is empty.

## Six-day shape after the theme drops

| Day | Intent | Hard rule |
|---|---|---|
| 1 | Vertical slice deployed | Something is live by end of day |
| 2 | Core feature depth | No new dependencies after today unless blocked |
| 3 | Second feature + polish | If behind, cut the second feature, not the demo path |
| 4 | Integrate, fix, redeploy | **Feature freeze** |
| 5 | Demo video, README, slides | No code changes to the demo path |
| 6 | Submit early, then improve | Submission first, improvement second |

Judging weights demo + problem clarity + README far above code elegance. Budget
time for them explicitly; they are deliverables, not afterthoughts.
