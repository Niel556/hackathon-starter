# Demo — 60–90 s, rehearsed

Judges remember the demo, not the code. Rehearse it out loud. Timing below is the
ceiling, not the target.

The current product tells one story, in order: **upload → understand → compare →
plan.** Keep the demo on that path. Everything else is decoration.

## Script

**0:00–0:15 — Problem.** "A utility bill changes every month. The number is
different, but nobody explains why — and nobody helps you decide if you can
actually pay it when it arrives."

**0:15–0:30 — Empty state.** Open the deployed URL. The empty state must not look
broken — just calm: "No bills yet / Add your first bill".

**0:30–0:45 — Upload.** Drop the newest bill (LESCO, from the prepared sample).
The reader runs (~3–8 s), stores the bill, redirects to the card.

**0:45–1:00 — The bill card.** Show: provider chip, amount due (Rs …), due date,
"Set aside Rs … per week", and the plain-language lines about what the bill says.

**1:00–1:20 — Why it changed.** Upload last month's bill (LESCO, one sample older).
The same card now shows the comparison against the previous bill — arithmetic over
stored numbers, so it cannot hallucinate.

**1:20–1:35 — Monthly picture.** Open `/overview`: monthly total across utilities,
per-utility share, bar chart, all-time total.

**1:35–1:45 — Close.** Weekly set-aside / forecast. What's next.

Total: ~45–60 s of talking + upload time. The full take should land around 60–90 s.

## Recording checklist

- [ ] 1080p, mic checked, notifications off, desktop clean
- [ ] 200% browser zoom so text is readable on a phone screen
- [ ] Seed data that looks realistic, not "test test test" — prepared images only,
      no live upload dependency
- [ ] Record the whole thing in one take if possible; 3 takes maximum, then ship
- [ ] Upload unlisted and paste the link into the submission early

## Live-demo failure plan

| Failure | Do this |
|---|---|
| Page is slow | Keep talking about the problem while it loads |
| Crash | Switch to the recorded video immediately, don't debug on stage |
| Wi-Fi dead | Video is already downloaded locally — play that |
| No AI key / extraction fails | Prepared images cached locally; never depend on live upload |

Always have the video. Always.

## The one thing that must work

**Step 4 — the comparison — is the product.** Step 2 alone is an OCR demo; step 4 is
the reason to open the app next month.

## README skeleton (superseded)

`README.md` at the repo root now holds the judge-facing skeleton (problem, screenshot,
how it works, run locally). This file no longer needs its own copy.
