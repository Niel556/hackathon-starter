# Start here (no coding experience needed)

You do not need to understand the code to ship this. You need to understand
**what each part does**, how to **run it**, and what to do **when it breaks**.

Read this once, then keep it open while you work.

---

## 1. The three boxes

Your app is three things talking to each other:

```
  ┌─────────────┐        ┌──────────────┐        ┌──────────────┐
  │  BROWSER    │  asks  │   SERVER     │  asks  │  DATABASE    │
  │  what the   │ ─────► │  our code    │ ─────► │  where bills │
  │  user sees  │        │  in src/     │        │  are stored  │
  └─────────────┘        └──────┬───────┘        └──────────────┘
                                │ asks
                                ▼
                         ┌──────────────┐
                         │  AI (Gemini) │
                         │  reads photo │
                         └──────────────┘
```

- **Browser** — the screen. `src/app/page.tsx` is the home page,
  `src/app/bills/page.tsx` is the bills page.
- **Server** — code that runs on a computer you don't see. It reads the photo,
  saves things, and decides what to show.
- **Database** — a spreadsheet that survives restarts. Right now it's a Postgres
  container on your laptop.
- **AI** — turns a photo into numbers.

When you click "Add a bill", the browser sends the photo to the server, the
server asks the AI to read it, saves the result to the database, then sends the
browser to a page showing it.

**That's the whole app.** Everything else is detail.

---

## 2. The only five commands

Open a terminal, `cd` into the project folder, then:

| Command | What it does | When |
|---|---|---|
| `npm run dev` | Starts the app on your laptop | Every time you work |
| `npm run check` | Checks the code isn't broken | Before you save/commit |
| `node scripts/try-extract.mjs samples/lesco-nov-2026.png` | Tests the AI on one photo | When a bill reads wrong |
| `node scripts/list-models.mjs` | Shows which AI models work | If AI errors appear |
| `git add -A && git commit -m "message" && git push` | Saves a snapshot to GitHub | Every time something works |

You do not need any other command. Really.

---

## 3. The daily loop

```
1. Open terminal → cd hackathon-starter → npm run dev
2. Open http://localhost:3000 in your browser
3. Change one thing (or ask me to)
4. Look at the browser. Does it still work?
5. npm run check        ← if this fails, nothing else matters
6. git commit + push    ← so you can always go back
```

Step 6 is the one beginners skip. Don't skip it. A working version you can
return to is worth more than a perfect version you lost.

---

## 4. When something breaks

Look at the **terminal** first — errors appear there, not in the browser.

| What you see | What it means | Do this |
|---|---|---|
| Blank page, no error | Server isn't running | Is `npm run dev` still open in a terminal? |
| `DATABASE_URL is not configured` | The database isn't connected | Check `.env.local` has a `DATABASE_URL=` line |
| `AI request failed (503)` | Gemini is overloaded | Retry; the app tries other models automatically |
| `Could not read this document` | The photo was unclear | Retake it, full bill in frame, good light |
| `npm run check` fails | A code change broke something | Tell me the exact error text |
| `port 3000 is already in use` | An old copy is still running | `pkill -f "[n]ext dev"` then start again |

**Golden rule:** copy the exact error text. "It doesn't work" costs an hour.
The error message usually contains the answer.

---

## 5. What you can safely ignore

You will see folders and files that look intimidating. Ignore:

- `node_modules/` — 300+ downloaded libraries. Never open it.
- `.next/` — build output. Delete it and it comes back.
- `package-lock.json` — a receipt for installed libraries.
- `src/lib/bills/repo.ts` — SQL. You don't need to read it.
- Anything in `docs/` except this file and `DEMO.md`.

The files worth knowing:

- `src/app/page.tsx` — the home page (what visitors see first)
- `src/app/bills/page.tsx` — the bills list
- `src/app/bills/[id]/page.tsx` — one bill's card
- `.env.local` — your secrets (never share, never commit)
- `docs/SPEC.md` — what we're building and why

---

## 6. Your job vs. my job

**Mine:** writing code, fixing errors, wiring services, explaining.

**Yours — and nobody else can do these:**

1. **Decide what the demo shows.** You know what a real bill looks like.
2. **Say it in plain words.** If you can't explain a screen in one sentence, the
   screen is wrong.
3. **Test on your phone**, on mobile data, before the judges see it.
4. **Keep the story.** Why does this matter? You're the one who has to answer
   that out loud.

You are not behind because you can't read the code. Most people at a hackathon
are building things they can't fully explain either.

---

## 7. What to say when you're stuck

Copy-paste this shape — it gets you a useful answer fast:

```
I did:        <the command or the click>
I expected:   <what should have happened>
I got:        <the exact error text, or what appeared instead>
```

That's it. Send that and we fix it in one round.
