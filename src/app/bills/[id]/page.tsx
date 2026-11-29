import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Info,
} from "lucide-react";

import { ProviderBadge } from "@/components/provider-badge";
import { SiteHeader } from "@/components/site-header";
import {
  compareBills,
  daysUntil,
  formatMoney,
  summarise,
  weeklySetAside,
  type Insight,
} from "@/lib/bills/insights";
import { getBill, getPreviousBill } from "@/lib/bills/repo";
import type { BillLineCategory } from "@/lib/bills/types";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const categoryLabel: Record<BillLineCategory, string> = {
  usage: "usage",
  rate: "rate",
  tax: "tax",
  fee: "fee",
  arrears: "arrears",
  other: "other",
};

function InsightRow({ insight }: { insight: Insight }) {
  const Icon =
    insight.tone === "warn" ? AlertTriangle : insight.tone === "good" ? CheckCircle2 : Info;

  return (
    <li className="flex gap-2.5 text-sm">
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          insight.tone === "warn"
            ? "text-warn"
            : insight.tone === "good"
              ? "text-accent"
              : "text-muted",
        )}
        aria-hidden
      />
      <span className="break-words-safe">{insight.text}</span>
    </li>
  );
}

function InsightList({ items }: { items: Insight[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((insight, index) => (
        <InsightRow key={index} insight={insight} />
      ))}
    </ul>
  );
}

function dueText(dueDate: string | null): string {
  const days = daysUntil(dueDate);
  if (!dueDate) return "No due date printed";
  if (days === null) return `Due ${dueDate}`;
  if (days < 0) return `Was due ${Math.abs(days)} days ago`;
  if (days === 0) return "Due today";
  return `Due in ${days} days · ${dueDate}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const billId = Number(id);
  const bill = Number.isInteger(billId) ? await getBill(billId) : null;
  return { title: bill ? `${bill.provider} bill` : "Bill" };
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

  const facts: { label: string; value: string }[] = [];
  if (bill.units_consumed !== null) {
    facts.push({
      label: "Usage",
      value: `${bill.units_consumed.toLocaleString()} ${bill.units_label ?? "units"}`,
    });
  }
  if (bill.unit_rate !== null) {
    facts.push({ label: "Rate", value: `${formatMoney(bill.unit_rate, bill.currency)}/unit` });
  }
  if (bill.fixed_charges !== null) {
    facts.push({ label: "Fixed", value: formatMoney(bill.fixed_charges, bill.currency) });
  }
  if (bill.taxes !== null) {
    facts.push({ label: "Taxes", value: formatMoney(bill.taxes, bill.currency) });
  }
  if (bill.arrears !== null && bill.arrears > 0) {
    facts.push({ label: "Arrears", value: formatMoney(bill.arrears, bill.currency) });
  }

  return (
    <>
      <SiteHeader current="bills" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <div className="flex items-center justify-between text-sm">
          <Link
            href="/bills"
            className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden />
            All bills
          </Link>
          <Link
            href="/overview"
            className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-foreground"
          >
            Overview
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <ProviderBadge provider={bill.provider} />
            {bill.confidence < 0.6 ? (
              <span className="inline-flex items-center gap-1.5 border border-warn/30 bg-warn-soft px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-warn">
                <AlertTriangle className="size-3" aria-hidden />
                Check against the original
              </span>
            ) : null}
          </div>

          <h1 className="mt-3 font-display text-3xl tracking-tight">
            {bill.provider} bill
          </h1>
          <p className="mt-1 text-sm text-muted">
            {bill.period_start && bill.period_end
              ? `${bill.period_start} → ${bill.period_end}`
              : bill.issue_date
                ? `Issued ${bill.issue_date}`
                : "Billing period not printed"}
            {bill.consumer_number ? ` · #${bill.consumer_number}` : ""}
          </p>
        </header>

        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="border border-line bg-surface p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">You owe</p>
            <p className="mt-1 font-display text-5xl leading-none tabular-nums tracking-tight">
              {formatMoney(bill.amount_due, bill.currency)}
            </p>
            <p
              className={cn(
                "mt-1.5 flex items-center gap-1.5 text-sm",
                days !== null && days <= 5 ? "font-medium text-warn" : "text-muted",
              )}
            >
              <CalendarClock className="size-4" aria-hidden />
              {dueText(bill.due_date)}
            </p>
            {bill.amount_after_due_date !== null ? (
              <p className="mt-1 text-xs text-muted">
                {formatMoney(bill.amount_after_due_date, bill.currency)} if paid after the
                due date
              </p>
            ) : null}
          </div>

          <div className="border border-accent/30 border-l-2 border-l-accent bg-accent-soft p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Set aside</p>
            {perWeek !== null ? (
              <>
                <p className="mt-1 font-display text-5xl leading-none tabular-nums tracking-tight text-accent">
                  {formatMoney(perWeek, bill.currency)}
                </p>
                <p className="mt-1.5 text-sm text-muted">
                  per week for {weeks} {weeks === 1 ? "week" : "weeks"}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">
                No future due date to plan against.
              </p>
            )}
          </div>
        </section>

        {facts.length > 0 ? (
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="border border-line bg-surface p-3.5">
                <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                  {fact.label}
                </dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <section className="mt-8">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            What this bill says
          </h2>
          <div className="mt-3 border border-line bg-surface p-5">
            <InsightList items={summary} />
          </div>
        </section>

        {previous ? (
          <section className="mt-8 border border-accent/30 border-l-2 border-l-accent bg-accent-soft p-5">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              Why it changed
            </h2>
            <p className="mt-1 text-xs text-muted">
              Compared with your previous {bill.provider} bill
              {previous.period_end ? ` (${previous.period_end})` : ""} of{" "}
              {formatMoney(previous.amount_due, previous.currency)}.
            </p>
            <div className="mt-4">
              <InsightList items={comparison} />
            </div>
          </section>
        ) : (
          <div className="mt-8 flex items-start gap-2.5 border border-dashed border-line p-4 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              Add last month&apos;s {bill.provider} bill to see why this one changed.
            </p>
          </div>
        )}

        {bill.lines.length > 0 ? (
          <section className="mt-8">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
              Charges on the bill
            </h2>
            <div className="mt-3 overflow-hidden border border-line bg-surface">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-line">
                  {bill.lines.map((line, index) => (
                    <tr key={index}>
                      <td className="w-full py-2.5 pl-4 pr-3">
                        <span className="flex items-baseline gap-2">
                          <span className="break-words-safe">{line.label}</span>
                          <span className="shrink-0 bg-background px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                            {categoryLabel[line.category] ?? line.category}
                          </span>
                          <span className="leader-rule" aria-hidden />
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-right tabular-nums">
                        {formatMoney(line.amount, bill.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-line bg-background/60">
                    <td className="py-2.5 pl-4 font-medium">Total</td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                      {formatMoney(bill.amount_due, bill.currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-2 text-xs text-muted">
              If these lines do not add up to the total, the bill includes charges that
              were not itemised.
            </p>
          </section>
        ) : null}

        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
              Original
            </h2>
            <a
              href={`/api/bills/${bill.id}/image`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-muted hover:text-foreground hover:underline"
            >
              Open full size
            </a>
          </div>
          <a
            href={`/api/bills/${bill.id}/image`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 block overflow-hidden border border-line bg-surface"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/bills/${bill.id}/image`}
              alt={`Original ${bill.provider} bill`}
              className="mx-auto max-h-[720px] w-full object-contain"
            />
          </a>
        </section>
      </main>
    </>
  );
}
