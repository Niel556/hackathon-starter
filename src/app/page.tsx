import Link from "next/link";

import { configured } from "@/lib/env";

const steps = [
  {
    title: "Add a bill",
    body: "Photograph it. LESCO, WAPDA, SNGPL or PTCL — any format.",
  },
  {
    title: "Read it in one screen",
    body: "What you owe, when it is due, and what the charges actually mean.",
  },
  {
    title: "Know what changed",
    body: "Add last month's bill and see whether usage or rates moved the number.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">Settle</span>
        <nav className="flex items-center gap-4 text-sm text-zinc-500">
          <Link href="/overview" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            Overview
          </Link>
          <Link href="/bills" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            Your bills →
          </Link>
        </nav>
      </header>

      <h1 className="mt-16 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
        Your bills,
        <br />
        explained.
      </h1>

      <p className="mt-5 max-w-lg text-lg text-zinc-600 dark:text-zinc-400">
        Photograph a utility bill. It tells you what you owe in plain language,
        what made the number change — and how much to put aside each week.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/bills"
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          Add a bill
        </Link>
        <Link
          href="/bills"
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          See a past bill
        </Link>
      </div>

      <ol className="mt-16 grid gap-6 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title}>
            <p className="text-xs font-mono text-zinc-400">0{index + 1}</p>
            <p className="mt-1 font-medium">{step.title}</p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{step.body}</p>
          </li>
        ))}
      </ol>

      <footer className="mt-20 flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800">
        <span
          className={
            configured.database
              ? "inline-flex items-center gap-1.5"
              : "inline-flex items-center gap-1.5 text-amber-600"
          }
        >
          <span
            className={
              configured.database
                ? "size-1.5 rounded-full bg-green-600"
                : "size-1.5 rounded-full bg-amber-500"
            }
          />
          database {configured.database ? "connected" : "not configured"}
        </span>
        <span
          className={
            configured.ai
              ? "inline-flex items-center gap-1.5"
              : "inline-flex items-center gap-1.5 text-amber-600"
          }
        >
          <span
            className={
              configured.ai
                ? "size-1.5 rounded-full bg-green-600"
                : "size-1.5 rounded-full bg-amber-500"
            }
          />
          reading {configured.ai ? "enabled" : "needs a key"}
        </span>
        <Link href="/api/health" className="hover:underline">
          /api/health
        </Link>
      </footer>
    </main>
  );
}
