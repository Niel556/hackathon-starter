import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Camera,
  ScanLine,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { ProviderBadge } from "@/components/provider-badge";
import { SiteHeader } from "@/components/site-header";
import { configured } from "@/lib/env";

const steps = [
  {
    icon: Camera,
    title: "Photograph it",
    body: "Any bill — LESCO, WAPDA, SNGPL or PTCL. A phone photo is enough.",
  },
  {
    icon: ScanLine,
    title: "Read it in one screen",
    body: "What you owe, when it is due, and what the charges actually mean.",
  },
  {
    icon: TrendingUp,
    title: "See what changed",
    body: "Add last month's bill and learn whether usage or rates moved the number.",
  },
];

function MockBill() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="absolute -inset-3 rounded-3xl bg-accent-soft" aria-hidden />
      <div className="relative rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <ProviderBadge provider="LESCO" />
          <span className="text-xs text-muted">November 2026</span>
        </div>

        <p className="mt-5 text-[11px] uppercase tracking-wider text-muted">You owe</p>
        <p className="mt-0.5 text-4xl font-semibold tabular-nums tracking-tight">
          Rs 21,300
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          <CalendarClock className="size-3.5" aria-hidden />
          Due in 24 days · 20 Dec 2026
        </p>

        <div className="mt-4 rounded-xl bg-accent-soft p-3.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Wallet className="size-4" aria-hidden />
            Set aside Rs 5,325 a week
          </p>
          <p className="mt-0.5 pl-6 text-xs text-muted">for the next 4 weeks</p>
        </div>

        <div className="mt-4 border-t border-line pt-3.5">
          <p className="text-xs font-medium">Why it changed</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            <span className="font-medium text-warn">Rs 2,848 (15%) more</span> than October.
            Usage rose 14% (56 kWh); taxes and fixed charges added Rs 411.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-line">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(60%_100%_at_50%_0%,var(--accent-soft),transparent)]"
            aria-hidden
          />
          <div className="relative mx-auto grid w-full max-w-4xl gap-12 px-5 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                LESCO · WAPDA · SNGPL · PTCL
              </p>

              <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
                Your bills,
                <br />
                <span className="text-accent">explained.</span>
              </h1>

              <p className="mt-4 max-w-md text-base leading-relaxed text-muted sm:text-lg">
                Photograph a utility bill. Settle tells you what you owe, why it
                changed since last month, and how much to set aside before the due
                date.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/bills"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
                >
                  Add your first bill
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/overview"
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-medium transition-colors hover:border-accent/40"
                >
                  See your month
                </Link>
              </div>

              <p className="mt-3 text-xs text-muted">
                No sign-up. A phone photo is enough.
              </p>
            </div>

            <MockBill />
          </div>
        </section>

        <section className="mx-auto w-full max-w-4xl px-5 py-14">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted">
            How it works
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="rounded-xl border border-line bg-surface p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-muted">0{index + 1}</span>
                </div>
                <p className="mt-4 font-medium">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-4xl px-5 pb-16">
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium">Your next bill is already on its way.</p>
              <p className="mt-1 text-sm text-muted">
                Add it now and Settle will show you what to put aside each week.
              </p>
            </div>
            <Link
              href="/bills"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
            >
              Add a bill
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-6 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={
                configured.database ? "size-1.5 rounded-full bg-accent" : "size-1.5 rounded-full bg-warn"
              }
              aria-hidden
            />
            database {configured.database ? "connected" : "not configured"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={
                configured.ai ? "size-1.5 rounded-full bg-accent" : "size-1.5 rounded-full bg-warn"
              }
              aria-hidden
            />
            reading {configured.ai ? "enabled" : "needs a key"}
          </span>
          <Link href="/api/health" className="hover:text-foreground hover:underline">
            /api/health
          </Link>
          <span className="ml-auto">Built for Pakistani utility bills.</span>
        </div>
      </footer>
    </>
  );
}
