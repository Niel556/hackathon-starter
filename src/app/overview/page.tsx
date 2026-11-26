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

function previousFor(month: MonthTotal | undefined, provider: string) {
  return month?.providers.find((entry) => entry.provider === provider);
}

export default async function OverviewPage() {
  const [months, all] = await Promise.all([monthlyTotals(12), overallStats()]);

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

  const [latest, previous] = months;
  const currency = latest.currency;
  const totalDelta = previous ? latest.amount - previous.amount : null;
  const totalPercent = previous ? percentChange(latest.amount, previous.amount) : null;

  const chart = [...months].reverse().slice(-6);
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
        {latest.label} · {latest.providers.length}{" "}
        {latest.providers.length === 1 ? "utility" : "utilities"}
      </p>

      <section className="mt-8 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <p className="text-xs uppercase tracking-wider text-zinc-500">
          Total across all utilities
        </p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">
          {formatMoney(latest.amount, currency)}
        </p>
        {previous ? (
          <p className="mt-2 text-sm">
            <Change amount={totalDelta ?? 0} percent={totalPercent} currency={currency} />{" "}
            <span className="text-zinc-500">vs {previous.label}</span>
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
          {latest.providers.map((entry) => {
            const before = previousFor(previous, entry.provider);
            const amountDelta = before ? entry.amount - before.amount : null;
            const amountPercent = before ? percentChange(entry.amount, before.amount) : null;
            const share =
              latest.amount > 0 ? Math.round((entry.amount / latest.amount) * 100) : 0;

            const units = formatUnits(entry.units, entry.unitsLabel);
            const beforeUnits = before?.units ?? null;
            const unitsDelta =
              entry.units !== null && beforeUnits !== null ? entry.units - beforeUnits : null;
            const unitsPercent =
              entry.units !== null && beforeUnits !== null
                ? percentChange(entry.units, beforeUnits)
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
                    "New this month"
                  ) : (
                    <>
                      <Change
                        amount={amountDelta}
                        percent={amountPercent}
                        currency={currency}
                      />{" "}
                      vs {previous?.label}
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
              const isLatest = month.month === latest.month;
              return (
                <div key={month.month} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={
                      isLatest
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
