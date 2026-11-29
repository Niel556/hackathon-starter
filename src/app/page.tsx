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
      <div className="relative border border-line bg-surface px-5 py-5 shadow-[6px_6px_0_0_var(--accent-soft)]">
        {/* A stamp, because the bill has been read — not a floating gradient card. */}
        <span
          className="absolute -right-3 -top-3 -rotate-6 border-2 border-danger px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-danger opacity-80"
          aria-hidden
        >
          Read
        </span>

        <div className="flex items-center justify-between">
          <ProviderBadge provider="LESCO" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Nov 2026
          </span>
        </div>

        <div className="mt-4 border-t border-dashed border-line pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Amount due
          </p>
          <p className="font-display text-4xl leading-none tracking-tight">
            Rs 21,300
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <CalendarClock className="size-3.5" aria-hidden />
            Due in 24 days · 20 Dec 2026
          </p>
        </div>

        <div className="mt-4 border-l-2 border-accent bg-accent-soft py-2 pl-3 pr-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Wallet className="size-4" aria-hidden />
            Set aside Rs 5,325 a week
          </p>
          <p className="mt-0.5 pl-6 text-xs text-muted">for the next 4 weeks</p>
        </div>

        <div className="mt-4 border-t border-line pt-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Why it changed
          </p>
          <p className="mt-1.5 text-xs leading-relaxed">
            <span className="font-medium text-warn">Rs 2,848 (15%) more</span> than
            October. Usage rose 14% (56 kWh); taxes and fixed charges added Rs 411.
          </p>
        </div>

        <p className="mt-4 border-t border-dashed border-line pt-2 text-center font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
          Settle · read from a photo
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <section className="border-b border-line">
          <div className="paper-rules mx-auto grid w-full max-w-4xl gap-12 px-5 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
            <div>
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                <span className="h-px w-6 bg-accent" aria-hidden />
                LESCO · WAPDA · SNGPL · PTCL
              </p>

              <h1 className="mt-5 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">
                Your bills,
                <br />
                <span className="italic text-accent">explained.</span>
              </h1>

              <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">
                Photograph a utility bill. Settle tells you what you owe, why it
                changed since last month, and how much to set aside before the due
                date.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href="/bills"
                  className="inline-flex items-center gap-2 rounded-sm bg-accent px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-on-accent transition-colors hover:bg-foreground"
                >
                  Add your first bill
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/overview"
                  className="inline-flex items-center gap-1.5 border-b border-line pb-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-foreground hover:text-foreground"
                >
                  See your month
                </Link>
              </div>

              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                No sign-up · a phone photo is enough
              </p>
            </div>

            <MockBill />
          </div>
        </section>

        <section className="mx-auto w-full max-w-4xl px-5 py-14">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            How it works
          </h2>
          <ol className="mt-5 grid gap-x-6 gap-y-8 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t-2 border-foreground/80 pt-4">
                <div className="flex items-center justify-between">
                  <step.icon className="size-4 text-accent" aria-hidden />
                  <span className="font-mono text-[10px] tracking-[0.14em] text-muted">
                    0{index + 1}
                  </span>
                </div>
                <p className="mt-3 font-display text-lg leading-tight">{step.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-line">
          <div className="mx-auto flex w-full max-w-4xl flex-col items-start justify-between gap-5 px-5 py-8 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-xl">Your next bill is already on its way.</p>
              <p className="mt-1 text-sm text-muted">
                Add it now and Settle will show you what to put aside each week.
              </p>
            </div>
            <Link
              href="/bills"
              className="inline-flex shrink-0 items-center gap-2 rounded-sm border border-accent px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-accent transition-colors hover:bg-accent hover:text-on-accent"
            >
              Add a bill
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-6 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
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
          <span className="ml-auto normal-case tracking-normal">
            Built for Pakistani utility bills.
          </span>
        </div>
      </footer>
    </>
  );
}
