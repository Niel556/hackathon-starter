import Link from "next/link";

import { getDb } from "@/lib/db";
import { formatMoney, daysUntil } from "@/lib/bills/insights";
import { listBills } from "@/lib/bills/repo";

import { UploadForm } from "./upload-form";

export const dynamic = "force-dynamic";

export default async function BillsPage() {
  const hasDatabase = Boolean(getDb());
  const bills = await listBills();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-14">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-zinc-500 hover:underline">
          ← Home
        </Link>
        <Link href="/overview" className="text-sm text-zinc-500 hover:underline">
          Overview →
        </Link>
      </div>

      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Your bills</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Add a bill. We read it, explain it, and tell you what to set aside.
      </p>

      <div className="mt-8">
        {hasDatabase ? (
          <UploadForm />
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              Database not configured
            </p>
            <p className="mt-2">
              Add <code>DATABASE_URL</code> to <code>.env.local</code> and run{" "}
              <code>db/schema.sql</code>. See <code>docs/COOKBOOK.md</code>.
            </p>
          </div>
        )}
      </div>

      {bills.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Recent
          </h2>
          <ul className="mt-3 space-y-2">
            {bills.map((bill) => {
              const days = daysUntil(bill.due_date);
              return (
                <li key={bill.id}>
                  <Link
                    href={`/bills/${bill.id}`}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
                  >
                    <div>
                      <p className="font-medium">{bill.provider}</p>
                      <p className="text-xs text-zinc-500">
                        {bill.period_start ?? "—"} → {bill.period_end ?? "—"}
                        {days !== null && days >= 0 ? ` · due in ${days}d` : ""}
                      </p>
                    </div>
                    <p className="font-semibold tabular-nums">
                      {formatMoney(bill.amount_due, bill.currency)}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <p className="mt-10 text-sm text-zinc-500">
          No bills yet. Add your first one above — two bills from the same provider
          unlock the monthly comparison.
        </p>
      )}
    </main>
  );
}
