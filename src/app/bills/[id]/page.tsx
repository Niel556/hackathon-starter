import Link from "next/link";
import { notFound } from "next/navigation";

import {
  compareBills,
  daysUntil,
  formatMoney,
  summarise,
  weeklySetAside,
  type Insight,
} from "@/lib/bills/insights";
import { getBill, getPreviousBill } from "@/lib/bills/repo";

export const dynamic = "force-dynamic";

function InsightList({ items }: { items: Insight[] }) {
  return (
    <ul className="space-y-2">
      {items.map((insight, index) => (
        <li key={index} className="flex gap-3 text-sm">
          <span
            className={
              insight.tone === "warn"
                ? "mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500"
                : insight.tone === "good"
                  ? "mt-1.5 size-1.5 shrink-0 rounded-full bg-green-600"
                  : "mt-1.5 size-1.5 shrink-0 rounded-full bg-zinc-400"
            }
          />
          <span className="text-zinc-700 dark:text-zinc-300">{insight.text}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const billId = Number(id);

  if (!Number.isInteger(billId) || billId <= 0) notFound();

  const bill = await getBill(billId);
  if (!bill) notFound();

  const previous = await getPreviousBill(bill.provider, bill);
  const days = daysUntil(bill.due_date);
  const { perWeek, weeks } = weeklySetAside(bill);
  const summary = summarise(bill);
  const comparison = previous ? compareBills(bill, previous) : [];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <div className="flex items-center justify-between">
        <Link href="/bills" className="text-sm text-zinc-500 hover:underline">
          ← Your bills
        </Link>
        <Link href="/overview" className="text-sm text-zinc-500 hover:underline">
          Overview →
        </Link>
      </div>

      <header className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{bill.provider}</h1>
          <p className="text-xs text-zinc-500">
            {bill.period_start && bill.period_end
              ? `${bill.period_start} → ${bill.period_end}`
              : bill.issue_date
                ? `Issued ${bill.issue_date}`
                : "Billing period not printed"}
            {bill.consumer_number ? ` · #${bill.consumer_number}` : ""}
          </p>
        </div>
        {bill.confidence < 0.6 ? (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            Check against the original
          </span>
        ) : null}
      </header>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
          <p className="text-xs uppercase tracking-wider text-zinc-500">You owe</p>
          <p className="mt-1 text-4xl font-semibold tabular-nums">
            {formatMoney(bill.amount_due, bill.currency)}
          </p>
          <p
            className={
              days !== null && days <= 5
                ? "mt-2 text-sm font-medium text-amber-600"
                : "mt-2 text-sm text-zinc-500"
            }
          >
            {bill.due_date
              ? days === null
                ? `Due ${bill.due_date}`
                : days < 0
                  ? `Was due ${Math.abs(days)} days ago`
                  : days === 0
                    ? "Due today"
                    : `Due in ${days} days · ${bill.due_date}`
              : "No due date printed"}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
          <p className="text-xs uppercase tracking-wider text-zinc-500">
            Set aside
          </p>
          {perWeek !== null ? (
            <>
              <p className="mt-1 text-4xl font-semibold tabular-nums">
                {formatMoney(perWeek, bill.currency)}
              </p>
              <p className="mt-2 text-sm text-zinc-500">
                per week for {weeks} {weeks === 1 ? "week" : "weeks"}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">
              No future due date to plan against.
            </p>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          What this bill says
        </h2>
        <div className="mt-3">
          <InsightList items={summary} />
        </div>
      </section>

      {previous ? (
        <section className="mt-8 rounded-xl bg-zinc-50 p-6 dark:bg-zinc-900">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Why it changed
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Compared with your previous {bill.provider} bill
            {previous.period_end ? ` (${previous.period_end})` : ""} of{" "}
            {formatMoney(previous.amount_due, previous.currency)}.
          </p>
          <div className="mt-4">
            <InsightList items={comparison} />
          </div>
        </section>
      ) : (
        <p className="mt-8 rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-zinc-700">
          Add last month&apos;s {bill.provider} bill to see why this one changed.
        </p>
      )}

      {bill.lines.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Charges on the bill
          </h2>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {bill.lines.map((line, index) => (
                <tr key={index}>
                  <td className="py-2 pr-4 text-zinc-700 dark:text-zinc-300">
                    {line.label}
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {formatMoney(line.amount, bill.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-zinc-300 dark:border-zinc-700">
                <td className="py-2 font-medium">Total</td>
                <td className="py-2 text-right font-semibold tabular-nums">
                  {formatMoney(bill.amount_due, bill.currency)}
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="mt-2 text-xs text-zinc-500">
            If these lines do not add up to the total, the bill includes charges that
            were not itemised.
          </p>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Original
        </h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/bills/${bill.id}/image`}
          alt={`Original ${bill.provider} bill`}
          className="mt-3 w-full rounded-xl border border-zinc-200 dark:border-zinc-800"
        />
      </section>
    </main>
  );
}
