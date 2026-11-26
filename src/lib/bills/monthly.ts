import { getDb } from "@/lib/db";

export type ProviderTotal = {
  provider: string;
  amount: number;
  units: number | null;
  unitsLabel: string | null;
  bills: number;
};

export type MonthTotal = {
  /** YYYY-MM */
  month: string;
  /** "November 2026" */
  label: string;
  amount: number;
  currency: string;
  providers: ProviderTotal[];
};

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function monthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  if (!year || !monthNumber) return month;
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * One row per (month, provider), summed.
 *
 * The month is the billing period where the bill prints one, falling back to
 * the issue date and then to upload time — so a bill always lands somewhere
 * instead of silently disappearing from the totals.
 */
export async function monthlyTotals(limitMonths = 12): Promise<MonthTotal[]> {
  const db = getDb();
  if (!db) return [];

  const rows = await db<Record<string, unknown>[]>`
    select
      to_char(
        date_trunc('month', coalesce(period_end, issue_date, created_at::date)),
        'YYYY-MM'
      ) as month,
      provider,
      sum(amount_due) as amount,
      sum(units_consumed) as units,
      max(units_label) as units_label,
      max(currency) as currency,
      count(*) as bills
    from bills
    group by 1, 2
    order by 1 desc, 2 asc
  `;

  const byMonth = new Map<string, MonthTotal>();

  for (const row of rows) {
    const month = String(row.month);
    const existing = byMonth.get(month) ?? {
      month,
      label: monthLabel(month),
      amount: 0,
      currency: String(row.currency ?? "PKR"),
      providers: [],
    };

    const amount = toNumber(row.amount) ?? 0;
    existing.amount += amount;
    existing.providers.push({
      provider: String(row.provider),
      amount,
      units: toNumber(row.units),
      unitsLabel: (row.units_label as string | null) ?? null,
      bills: Number(row.bills ?? 1),
    });

    byMonth.set(month, existing);
  }

  return [...byMonth.values()]
    .sort((a, b) => b.month.localeCompare(a.month))
    .slice(0, limitMonths);
}

export type OverallStats = {
  total: number;
  currency: string;
  bills: number;
  providers: number;
  firstMonth: string | null;
  lastMonth: string | null;
};

export async function overallStats(): Promise<OverallStats> {
  const db = getDb();
  if (!db)
    return {
      total: 0,
      currency: "PKR",
      bills: 0,
      providers: 0,
      firstMonth: null,
      lastMonth: null,
    };

  const [row] = await db<Record<string, unknown>[]>`
    select
      sum(amount_due) as total,
      max(currency) as currency,
      count(*) as bills,
      count(distinct provider) as providers,
      to_char(min(coalesce(period_end, issue_date, created_at::date)), 'YYYY-MM') as first_month,
      to_char(max(coalesce(period_end, issue_date, created_at::date)), 'YYYY-MM') as last_month
    from bills
  `;

  return {
    total: toNumber(row?.total) ?? 0,
    currency: String(row?.currency ?? "PKR"),
    bills: Number(row?.bills ?? 0),
    providers: Number(row?.providers ?? 0),
    firstMonth: (row?.first_month as string | null) ?? null,
    lastMonth: (row?.last_month as string | null) ?? null,
  };
}

/** Percentage change, or null when there is no baseline to compare against. */
export function percentChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}
