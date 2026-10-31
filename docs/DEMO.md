# Demo — 3 minutes, rehearsed 5 times

Judges remember the demo, not the code. Rehearse it out loud. Timing below is
the ceiling, not the target.

## Script

**0:00–0:20 — Problem**
"Students miss deadlines because three portals disagree. We built one place that
knows all of them."

**0:20–2:15 — The product, in the order a user would use it**
1. Land on the deployed URL (not localhost).
2. Show the empty state — it must not look broken.
3. Do the core action once, slowly, narrating what changed.
4. Show the result persisting: refresh the page. This silently proves the
   database is real, which judges doubt.
5. Show the second-best feature for 20 seconds. No more.

**2:15–2:40 — How it works (one slide, three bullets)**
Stack, one interesting technical decision, one thing that was hard.

**2:40–3:00 — What's next**
Two sentences. Then stop talking. Do not run over.

## Recording checklist

- [ ] 1080p, mic checked, notifications off, desktop clean
- [ ] 200% browser zoom so text is readable on a phone screen
- [ ] Seed data that looks realistic, not "test test test"
- [ ] Record the whole thing in one take if possible; 3 takes maximum, then ship
- [ ] Upload unlisted and paste the link into the submission early

## Live-demo failure plan

| Failure | Do this |
|---|---|
| Page is slow | Keep talking about the problem while it loads |
| Crash | Switch to the recorded video immediately, don't debug on stage |
| Wi-Fi dead | Video is already downloaded locally — play that |
| Question you can't answer | "We didn't get to that; here's what we'd do." Honest beats bluffing |

Always have the video. Always.

## README skeleton (write this on day 5, not day 6)

```md
# Project name
One-sentence problem statement.

![screenshot](docs/screenshot.png)

## Live demo
https://…   ·   ## Demo video
https://…

## How it works
Stack + the one non-obvious decision.

## Run locally
cp .env.example .env.local   # then fill in
npm install && npm run dev
```
