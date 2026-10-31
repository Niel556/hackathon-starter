import Link from "next/link";

import { configured } from "@/lib/env";

const nextSteps = [
  ["Read the plan", "docs/PREP.md — the 24 days before the theme drops"],
  ["Fill the spec", "docs/SPEC.md — one page, kills most ambiguity"],
  ["Wire the database", "docs/COOKBOOK.md — Postgres in about 5 minutes"],
  ["Copy the slice", "/dashboard — read + form + server action, ready to clone"],
  ["Rehearse the demo", "docs/DEMO.md — a 3-minute script you can actually deliver"],
];

export default function Home() {
  const status = [
    { label: "Database", ok: configured.database },
    { label: "AI", ok: configured.ai },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-20">
      <p className="text-xs font-medium uppercase tracking-widest text-blue-600">
        hackathon launchpad
      </p>

      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
        Day 1 starts at hour zero, not hour eight.
      </h1>

      <p className="mt-4 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
        Working scaffold: deployable, database-ready, AI-ready, and documented so an
        assistant can pick it up without re-reading the whole repo.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {status.map((item) => (
          <span
            key={item.label}
            className={
              item.ok
                ? "inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800 dark:bg-green-950 dark:text-green-300"
                : "inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"
            }
          >
            <span
              className={
                item.ok
                  ? "size-1.5 rounded-full bg-green-600"
                  : "size-1.5 rounded-full bg-zinc-400"
              }
            />
            {item.label} {item.ok ? "configured" : "not configured"}
          </span>
        ))}
        <a href="/api/health" className="text-xs text-zinc-500 underline-offset-2 hover:underline">
          /api/health
        </a>
      </div>

      <nav className="mt-10 grid gap-3">
        {nextSteps.map(([title, description]) => (
          <div
            key={title}
            className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
          >
            <p className="text-sm font-medium">{title}</p>
            <p className="mt-0.5 font-mono text-xs text-zinc-500">{description}</p>
          </div>
        ))}
      </nav>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/dashboard"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Open the vertical slice
        </Link>
        <Link
          href="/ai-demo"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Try streaming AI
        </Link>
      </div>
    </main>
  );
}
