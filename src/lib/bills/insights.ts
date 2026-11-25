import type { Bill } from "./types";

export type Insight = {
  tone: "neutral" | "warn" | "good";
  text: string;
};

export function formatMoney(amount: number | null, currency = "PKR"): string {
  if (amount === null) return "—";
  try {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

export function daysUntil(dateIso: string | null, today = new Date()): number | null {
  if (!dateIso) return null;
  const due = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;

  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - start.getTime()) / 86_400_000);
}

function pct(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

/**
 * Three plain-language lines about a single bill. This is what replaces the
 * grid of numbers a person cannot interpret.
 */
export function summarise(bill: Bill, today = new Date()): Insight[] {
  const out: Insight[] = [];
  const days = daysUntil(bill.due_date, today);

  if (days === null) {
    out.push({ tone: "neutral", text: "No due date is printed on this bill." });
  } else if (days < 0) {
    out.push({ tone: "warn", text: `Was due ${Math.abs(days)} days ago.` });
  } else if (days === 0) {
    out.push({ tone: "warn", text: "Due today." });
  } else {
    out.push({ tone: days <= 5 ? "warn" : "neutral", text: `Due in ${days} days.` });
  }

  if (bill.units_consumed !== null) {
    const unit = bill.units_label ?? (bill.provider === "SNGPL" ? "MMBTU" : "kWh");
    out.push({
      tone: "neutral",
      text: `You used ${bill.units_consumed.toLocaleString()} ${unit}.`,
    });
  }

  if (bill.arrears !== null && bill.arrears > 0) {
    out.push({
      tone: "warn",
      text: `${formatMoney(bill.arrears, bill.currency)} of this is unpaid from before.`,
    });
  } else if (bill.taxes !== null && bill.amount_due > 0) {
    const share = Math.round((bill.taxes / bill.amount_due) * 100);
    out.push({
      tone: "neutral",
      text: `${share}% of the bill is taxes and fixed charges.`,
    });
  }

  return out.slice(0, 3);
}

/**
 * The real product: explain the change between two bills instead of just
 * showing two numbers. Deliberately arithmetic — every claim is traceable to a
 * column, so nothing can hallucinate.
 */
export function compareBills(current: Bill, previous: Bill): Insight[] {
  const out: Insight[] = [];
  const amountDelta = current.amount_due - previous.amount_due;
  const amountPct = pct(current.amount_due, previous.amount_due);

  if (Math.abs(amountDelta) < 1) {
    out.push({ tone: "neutral", text: "Almost the same as last month." });
  } else {
    const direction = amountDelta > 0 ? "up" : "down";
    const magnitude = formatMoney(Math.abs(amountDelta), current.currency);
    const suffix = amountPct === null ? "" : ` (${Math.abs(amountPct).toFixed(0)}%)`;
    out.push({
      tone: amountDelta > 0 ? "warn" : "good",
      text: `${magnitude}${suffix} ${direction} from last month.`,
    });
  }

  if (current.units_consumed !== null && previous.units_consumed !== null) {
    const unitsDelta = current.units_consumed - previous.units_consumed;
    const unitsPct = pct(current.units_consumed, previous.units_consumed);
    if (Math.abs(unitsDelta) < 0.01) {
      out.push({ tone: "neutral", text: "You used the same amount as last month." });
    } else {
      out.push({
        tone: "neutral",
        text: `Usage ${unitsDelta > 0 ? "rose" : "fell"} ${Math.abs(unitsPct ?? 0).toFixed(0)}% (${Math.abs(unitsDelta).toLocaleString()} ${current.units_label ?? "units"}).`,
      });
    }

    // The sentence that makes this a product: usage vs. price.
    const usagePct = unitsPct ?? 0;
    if (amountPct !== null && Math.abs(usagePct) > 2 && amountPct > usagePct + 8) {
      out.push({
        tone: "warn",
        text: "Most of the increase is the rate and charges — not your usage.",
      });
    } else if (amountPct !== null && Math.abs(usagePct) > 2 && amountPct < usagePct - 8) {
      out.push({
        tone: "good",
        text: "Your bill grew less than your usage — charges went down.",
      });
    }
  }

  const taxDelta =
    current.taxes !== null && previous.taxes !== null ? current.taxes - previous.taxes : null;
  if (taxDelta !== null && Math.abs(taxDelta) > 50) {
    out.push({
      tone: "neutral",
      text: `Taxes and fixed charges ${taxDelta > 0 ? "increased" : "decreased"} by ${formatMoney(Math.abs(taxDelta), current.currency)}.`,
    });
  }

  return out.slice(0, 3);
}

/**
 * The one budgeting job this app does: turn a due date and an amount into a
 * weekly amount a person can actually act on.
 */
export function weeklySetAside(bill: Bill, today = new Date()): {
  perWeek: number | null;
  weeks: number | null;
} {
  const days = daysUntil(bill.due_date, today);
  if (days === null || days <= 0) return { perWeek: null, weeks: null };

  const weeks = Math.max(1, Math.ceil(days / 7));
  return { perWeek: Math.ceil(bill.amount_due / weeks), weeks };
}
