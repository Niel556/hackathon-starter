import Link from "next/link";

import { formatMoney } from "@/lib/bills/insights";
import {
  monthLabel,
  monthlyTotals,
  overallStats,
  percentChange,
  type MonthTotal,
} from "@/lib/bills/monthly";

export const dynamic = "force-dynamic";

function formatUnits(value: number | null, label: string | null): string | null {
  if (value === null) return null;
  const rounded = value.toLocaleString("en-PK", { maximumFractionDigits: 1 });
  return `${rounded} ${label ?? "units"}`;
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
    return <span className="text-zinc-500">same as last month</span>;
  }

  const up = amount > 0;
  return (
    <span className={up ? "text-amber-600" : "text-green-600"}>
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
      <main className="mx-auto w-full max-w-3xl px-6 py-14">
        <Link href="/" className="text-sm text-zinc-500 hover:underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Your month</h1>
        <p className="mt-6 rounded-xl border border-dashed border-zinc-300 p-6 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          No bills yet. Add one and this page will total your utilities, show your
          usage, and tell you what changed since last month.
        </p>
        <Link
          href="/bills"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          Add a bill
        </Link>
      </main>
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

  const chart = months
    .filter((month) => month.month <= selectedKey)
    .slice(0, 6)
    .reverse();
  const chartMax = Math.max(...chart.map((month) => month.amount), 1);
  // Two Septembers in one chart would otherwise read as the same month.
  const chartSpansYears =
    new Set(chart.map((month) => month.month.slice(0, 4))).size > 1;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-14">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-zinc-500 hover:underline">
          ← Home
        </Link>
        <Link href="/bills" className="text-sm text-zinc-500 hover:underline">
          Your bills →
        </Link>
      </div>

      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Your month</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        {selected.label} · {selected.providers.length}{" "}
        {selected.providers.length === 1 ? "utility" : "utilities"}
      </p>

      {months.length > 1 ? (
        <nav className="mt-5 flex flex-wrap gap-2">
          {months.map((month) => (
            <Link
              key={month.month}
              href={`/overview?month=${month.month}`}
              className={
                month.month === selectedKey
                  ? "rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-600 transition-colors hover:border-zinc-500 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-500"
              }
            >
              {month.label}
            </Link>
          ))}
        </nav>
      ) : null}

      <section className="mt-8 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <p className="text-xs uppercase tracking-wider text-zinc-500">
          Total across all utilities
        </p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">
          {formatMoney(selected.amount, currency)}
        </p>
        {before ? (
          <p className="mt-2 text-sm">
            <Change amount={totalDelta ?? 0} percent={totalPercent} currency={currency} />{" "}
            <span className="text-zinc-500">vs {before.label}</span>
          </p>
        ) : months.length > 1 ? (
          <p className="mt-2 text-sm text-zinc-500">
            No {monthLabel(beforeKey)} bills on record, so there is nothing to compare
            against.
          </p>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">
            First month on record — add last month&apos;s bills to see the change.
          </p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Where it went
        </h2>
        <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {selected.providers.map((entry) => {
            const prior = providerIn(before, entry.provider);
            const amountDelta = prior ? entry.amount - prior.amount : null;
            const amountPercent = prior ? percentChange(entry.amount, prior.amount) : null;
            const share =
              selected.amount > 0 ? Math.round((entry.amount / selected.amount) * 100) : 0;

            const units = formatUnits(entry.units, entry.unitsLabel);
            const priorUnits = prior?.units ?? null;
            const unitsDelta =
              entry.units !== null && priorUnits !== null ? entry.units - priorUnits : null;
            const unitsPercent =
              entry.units !== null && priorUnits !== null
                ? percentChange(entry.units, priorUnits)
                : null;

            return (
              <li key={entry.provider} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="font-medium">{entry.provider}</p>
                    <p className="text-xs text-zinc-500">
                      {entry.bills} {entry.bills === 1 ? "bill" : "bills"} · {share}% of the
                      total
                      {units ? ` · ${units}` : ""}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">
                    {formatMoney(entry.amount, currency)}
                  </p>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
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
        <section className="mt-8">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Monthly totals
          </h2>
          <div className="mt-4 flex h-40 items-end gap-2">
            {chart.map((month) => {
              const height = Math.max(4, (month.amount / chartMax) * 100);
              const isSelected = month.month === selectedKey;
              return (
                <div key={month.month} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={
                      isSelected
                        ? "w-full rounded-t bg-blue-600"
                        : "w-full rounded-t bg-zinc-300 dark:bg-zinc-700"
                    }
                    style={{ height: `${height}%` }}
                    title={`${month.label}: ${formatMoney(month.amount, currency)}`}
                  />
                  <span className="text-[10px] text-zinc-500">
                    {month.label.slice(0, 3)}
                    {chartSpansYears ? ` ${month.month.slice(2, 4)}` : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          All time
        </h2>
        <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
          <span className="font-semibold">{formatMoney(all.total, all.currency)}</span> across{" "}
          {all.bills} {all.bills === 1 ? "bill" : "bills"} from {all.providers}{" "}
          {all.providers === 1 ? "utility" : "utilities"}
          {all.firstMonth && all.lastMonth
            ? ` · ${monthLabel(all.firstMonth)} → ${monthLabel(all.lastMonth)}`
            : ""}
        </p>
      </section>
    </main>
  );
}
