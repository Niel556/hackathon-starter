import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarRange, ReceiptText } from "lucide-react";

import { ProviderBadge } from "@/components/provider-badge";
import { SiteHeader } from "@/components/site-header";
import { formatMoney } from "@/lib/bills/insights";
import {
  monthLabel,
  monthlyTotals,
  overallStats,
  percentChange,
  type MonthTotal,
} from "@/lib/bills/monthly";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Overview" };

function formatUnits(value: number | null, label: string | null): string | null {
  if (value === null) return null;
  const rounded = value.toLocaleString("en-PK", { maximumFractionDigits: 1 });
  return `${rounded} ${label ?? "units"}`;
}

function compactMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return formatMoney(amount, currency);
  }
}

/** The calendar month before `month` (YYYY-MM), e.g. 2026-01 -> 2025-12. */
function previousMonthKey(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 2, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function Change({
  amount,
  percent,
  currency,
}: {
  amount: number;
  percent: number | null;
  currency: string;
}) {
  if (Math.abs(amount) < 1) {
    return <span className="text-muted">same as last month</span>;
  }

  const up = amount > 0;
  return (
    <span
      className={up ? "font-medium text-warn" : "font-medium text-accent"}
    >
      {up ? "↑" : "↓"} {formatMoney(Math.abs(amount), currency)}
      {percent === null ? "" : ` (${Math.abs(percent).toFixed(0)}%)`}
    </span>
  );
}

function providerIn(month: MonthTotal | undefined, provider: string) {
  return month?.providers.find((entry) => entry.provider === provider);
}

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const [months, all, params] = await Promise.all([
    monthlyTotals(12),
    overallStats(),
    searchParams,
  ]);

  if (months.length === 0) {
    return (
      <>
        <SiteHeader current="overview" />
        <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
          <h1 className="font-display text-3xl tracking-tight">Your month</h1>
          <div className="mt-6 flex flex-col items-center border border-dashed border-line px-6 py-14 text-center">
            <span className="grid size-10 place-items-center border border-line text-accent">
              <ReceiptText className="size-5" aria-hidden />
            </span>
            <p className="mt-3 font-medium">No bills yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Add a bill and this page will total your utilities, show your usage, and
              tell you what changed since last month.
            </p>
            <Link
              href="/bills"
              className="mt-4 inline-flex items-center gap-2 rounded-sm bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-on-accent transition-colors hover:bg-foreground"
            >
              Add a bill
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </main>
      </>
    );
  }

  const requested = params.month;
  const billCount = (month: MonthTotal) =>
    month.providers.reduce((sum, entry) => sum + entry.bills, 0);
  // Open on the month with the most bills: with sparse uploads, the newest
  // month is often a single test bill while the interesting month sits behind.
  // `months` is newest-first, so ties keep the newer month.
  const defaultMonth = months.reduce((best, month) =>
    billCount(month) > billCount(best) ? month : best,
  );

  const selectedKey =
    requested && months.some((month) => month.month === requested)
      ? requested
      : defaultMonth.month;

  const selected = months.find((month) => month.month === selectedKey) ?? months[0];
  const beforeKey = previousMonthKey(selectedKey);
  const before = months.find((month) => month.month === beforeKey);

  const currency = selected.currency;
  const totalDelta = before ? selected.amount - before.amount : null;
  const totalPercent = before ? percentChange(selected.amount, before.amount) : null;
  const billTotal = billCount(selected);

  const chart = months
    .filter((month) => month.month <= selectedKey)
    .slice(0, 6)
    .reverse();
  const chartMax = Math.max(...chart.map((month) => month.amount), 1);
  // Two Septembers in one chart would otherwise read as the same month.
  const chartSpansYears =
    new Set(chart.map((month) => month.month.slice(0, 4))).size > 1;

  return (
    <>
      <SiteHeader current="overview" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl tracking-tight">Your month</h1>
            <p className="mt-1 text-sm text-muted">
              {selected.label} · {selected.providers.length}{" "}
              {selected.providers.length === 1 ? "utility" : "utilities"}
            </p>
          </div>
          <Link
            href="/bills"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
          >
            All bills
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        {months.length > 1 ? (
          <nav
            className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Choose a month"
          >
            {months.map((month) => (
              <Link
                key={month.month}
                href={`/overview?month=${month.month}`}
                aria-current={month.month === selectedKey ? "page" : undefined}
                className={
                  month.month === selectedKey
                    ? "shrink-0 bg-foreground px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-background"
                    : "shrink-0 border border-line bg-surface px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:border-accent/40 hover:text-foreground"
                }
              >
                {month.label}
              </Link>
            ))}
          </nav>
        ) : null}

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="border border-line bg-surface p-5 sm:col-span-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
              Total across all utilities
            </p>
            <p className="mt-1 font-display text-5xl leading-none tabular-nums tracking-tight">
              {formatMoney(selected.amount, currency)}
            </p>
            {before ? (
              <p className="mt-1.5 text-sm text-muted">
                <Change
                  amount={totalDelta ?? 0}
                  percent={totalPercent}
                  currency={currency}
                />{" "}
                <span>vs {before.label}</span>
              </p>
            ) : months.length > 1 ? (
              <p className="mt-1.5 text-sm text-muted">
                No {monthLabel(beforeKey)} bills on record, so there is nothing to compare
                against.
              </p>
            ) : (
              <p className="mt-1.5 text-sm text-muted">
                First month on record — add last month&apos;s bills to see the change.
              </p>
            )}
          </div>

          <div className="border border-line bg-surface p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Bills this month</p>
            <p className="mt-1 font-display text-5xl leading-none tabular-nums tracking-tight">
              {billTotal}
            </p>
            <p className="mt-1.5 text-sm text-muted">
              from {selected.providers.length}{" "}
              {selected.providers.length === 1 ? "utility" : "utilities"}
            </p>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted">
            Where it went
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {selected.providers.map((entry) => {
              const prior = providerIn(before, entry.provider);
              const amountDelta = prior ? entry.amount - prior.amount : null;
              const amountPercent = prior
                ? percentChange(entry.amount, prior.amount)
                : null;
              const share =
                selected.amount > 0
                  ? Math.round((entry.amount / selected.amount) * 100)
                  : 0;

              const units = formatUnits(entry.units, entry.unitsLabel);
              const priorUnits = prior?.units ?? null;
              const unitsDelta =
                entry.units !== null && priorUnits !== null
                  ? entry.units - priorUnits
                  : null;
              const unitsPercent =
                entry.units !== null && priorUnits !== null
                  ? percentChange(entry.units, priorUnits)
                  : null;

              return (
                <li key={entry.provider} className="border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-2">
                    <ProviderBadge provider={entry.provider} />
                    <span className="text-xs tabular-nums text-muted">{share}%</span>
                  </div>

                  <p className="mt-3 font-display text-3xl leading-none tabular-nums tracking-tight">
                    {formatMoney(entry.amount, currency)}
                  </p>

                  <div
                    className="mt-2 h-1.5 overflow-hidden bg-line"
                    role="presentation"
                  >
                    <div
                      className="h-full bg-accent"
                      style={{ width: `${Math.max(share, 2)}%` }}
                    />
                  </div>

                  <p className="mt-2.5 text-xs text-muted">
                    {units ? `${units} · ` : ""}
                    {amountDelta === null ? (
                      before
                        ? `No ${entry.provider} bill in ${before.label}`
                        : `No earlier ${entry.provider} bill to compare`
                    ) : (
                      <>
                        <Change
                          amount={amountDelta}
                          percent={amountPercent}
                          currency={currency}
                        />{" "}
                        vs {before?.label}
                      </>
                    )}
                    {unitsDelta !== null && Math.abs(unitsDelta) >= 0.01 ? (
                      <>
                        {" · usage "}
                        {unitsDelta > 0 ? "up" : "down"}{" "}
                        {Math.abs(unitsPercent ?? 0).toFixed(0)}%
                      </>
                    ) : null}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {chart.length > 1 ? (
          <section className="mt-8 border border-line bg-surface p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xs font-medium uppercase tracking-wider text-muted">
                Monthly totals
              </h2>
              <span className="text-xs text-muted">last {chart.length} months</span>
            </div>
            <div className="mt-6 flex items-end gap-2 sm:gap-3">
              {chart.map((month) => {
                const height = Math.max(4, (month.amount / chartMax) * 100);
                const isSelected = month.month === selectedKey;
                return (
                  <div
                    key={month.month}
                    className="flex flex-1 flex-col items-center gap-1.5"
                    title={`${month.label}: ${formatMoney(month.amount, currency)}`}
                  >
                    <span className="text-[9px] tabular-nums text-muted sm:text-[10px]">
                      {compactMoney(month.amount, currency)}
                    </span>
                    {/* The track needs a definite height, otherwise a percentage
                        bar inside it collapses to nothing. */}
                    <div className="mx-auto flex h-32 w-full max-w-12 items-end">
                      <div
                        className={
                          isSelected
                            ? "w-full bg-accent"
                            : "w-full bg-muted/30"
                        }
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted">
                      {month.label.slice(0, 3)}
                      {chartSpansYears ? ` ${month.month.slice(2, 4)}` : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <section className="mt-8 border border-line bg-surface p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center border border-line text-accent">
              <CalendarRange className="size-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-xs font-medium uppercase tracking-wider text-muted">
                All time
              </h2>
              <p className="mt-1 text-sm text-muted">
                <span className="font-semibold text-foreground">
                  {formatMoney(all.total, all.currency)}
                </span>{" "}
                across {all.bills} {all.bills === 1 ? "bill" : "bills"} from {all.providers}{" "}
                {all.providers === 1 ? "utility" : "utilities"}
                {all.firstMonth && all.lastMonth
                  ? ` · ${monthLabel(all.firstMonth)} → ${monthLabel(all.lastMonth)}`
                  : ""}
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
