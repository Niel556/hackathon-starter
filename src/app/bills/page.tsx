import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ReceiptText } from "lucide-react";

import { ProviderBadge } from "@/components/provider-badge";
import { SiteHeader } from "@/components/site-header";
import { getDb } from "@/lib/db";
import { daysUntil, formatMoney } from "@/lib/bills/insights";
import { listBills } from "@/lib/bills/repo";

import { UploadForm } from "./upload-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your bills" };

function DueChip({ dueDate }: { dueDate: string | null }) {
  const days = daysUntil(dueDate);

  if (days === null) {
    return <span className="text-xs text-muted">No due date</span>;
  }
  if (days < 0) {
    return (
      <span className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
        Overdue
      </span>
    );
  }
  if (days <= 5) {
    return (
      <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn">
        Due in {days}d
      </span>
    );
  }
  return (
    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
      Due in {days}d
    </span>
  );
}

export default async function BillsPage() {
  const hasDatabase = Boolean(getDb());
  const bills = await listBills();

  return (
    <>
      <SiteHeader current="bills" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Your bills</h1>
            <p className="mt-1 text-sm text-muted">
              Photograph a bill. Settle reads it, explains it, and tells you what to set
              aside.
            </p>
          </div>
          {bills.length > 0 ? (
            <Link
              href="/overview"
              className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
            >
              Monthly overview
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </div>

        <div className="mt-6">
          {hasDatabase ? (
            <UploadForm />
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-surface p-6 text-sm">
              <p className="font-medium">Database not configured</p>
              <p className="mt-1.5 text-muted">
                Add <code className="font-mono text-xs">DATABASE_URL</code> to{" "}
                <code className="font-mono text-xs">.env.local</code> and run{" "}
                <code className="font-mono text-xs">db/schema.sql</code>. See{" "}
                <code className="font-mono text-xs">docs/COOKBOOK.md</code>.
              </p>
            </div>
          )}
        </div>

        {bills.length > 0 ? (
          <section className="mt-8">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xs font-medium uppercase tracking-wider text-muted">
                Recent bills
              </h2>
              <span className="text-xs text-muted">
                {bills.length} {bills.length === 1 ? "bill" : "bills"}
              </span>
            </div>

            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {bills.map((bill) => (
                <li key={bill.id}>
                  <Link
                    href={`/bills/${bill.id}`}
                    className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ProviderBadge provider={bill.provider} />
                      <DueChip dueDate={bill.due_date} />
                    </div>

                    <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight">
                      {formatMoney(bill.amount_due, bill.currency)}
                    </p>

                    <p className="mt-0.5 text-xs text-muted">
                      {bill.period_start && bill.period_end
                        ? `${bill.period_start} → ${bill.period_end}`
                        : bill.issue_date
                          ? `Issued ${bill.issue_date}`
                          : "Billing period not printed"}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                      <span className="text-xs text-muted">
                        {bill.units_consumed !== null
                          ? `${bill.units_consumed.toLocaleString()} ${bill.units_label ?? "units"}`
                          : "View details"}
                      </span>
                      <ArrowRight
                        className="size-3.5 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                        aria-hidden
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <div className="mt-10 flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
              <ReceiptText className="size-5" aria-hidden />
            </span>
            <p className="mt-3 font-medium">No bills yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted">
              Add your first bill above. Two bills from the same provider unlock the
              month-over-month comparison.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
