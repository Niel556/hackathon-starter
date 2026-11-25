import { getDb } from "@/lib/db";

import type { Bill, BillLine, BillLineCategory, Extraction } from "./types";

/**
 * postgres.js returns `numeric` as a string to preserve precision. Every number
 * that leaves this module must be a real number, or the UI renders "12345.00"
 * and arithmetic silently becomes string concatenation.
 */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toIsoDate(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

type BillRow = Record<string, unknown>;

function rowToBill(row: BillRow, lines: BillLine[] = []): Bill {
  return {
    id: Number(row.id),
    provider: String(row.provider),
    currency: String(row.currency),
    consumer_number: (row.consumer_number as string | null) ?? null,
    amount_due: toNumber(row.amount_due) ?? 0,
    amount_after_due_date: toNumber(row.amount_after_due_date),
    issue_date: toIsoDate(row.issue_date),
    due_date: toIsoDate(row.due_date),
    period_start: toIsoDate(row.period_start),
    period_end: toIsoDate(row.period_end),
    units_consumed: toNumber(row.units_consumed),
    units_label: (row.units_label as string | null) ?? null,
    unit_rate: toNumber(row.unit_rate),
    fixed_charges: toNumber(row.fixed_charges),
    taxes: toNumber(row.taxes),
    arrears: toNumber(row.arrears),
    lines,
    confidence: toNumber(row.confidence) ?? 0,
    image_mime: String(row.image_mime ?? "image/jpeg"),
    created_at: row.created_at instanceof Date ? row.created_at : new Date(String(row.created_at)),
  };
}

export async function insertBill(
  extraction: Extraction,
  image: { base64: string; mime: string },
  rawText: string,
): Promise<number> {
  const db = getDb();
  if (!db) throw new Error("DATABASE_URL is not configured");

  const needsReview = extraction.confidence < 0.6;

  return db.begin(async (tx) => {
    const [row] = await tx<{ id: number }[]>`
      insert into bills (
        provider, currency, consumer_number,
        amount_due, amount_after_due_date,
        issue_date, due_date, period_start, period_end,
        units_consumed, units_label, unit_rate,
        fixed_charges, taxes, arrears,
        confidence, needs_review,
        image_mime, image_data, raw_extraction
      ) values (
        ${extraction.provider}, ${extraction.currency}, ${extraction.consumer_number},
        ${extraction.amount_due}, ${extraction.amount_after_due_date},
        ${extraction.issue_date}, ${extraction.due_date},
        ${extraction.period_start}, ${extraction.period_end},
        ${extraction.units_consumed}, ${extraction.units_label}, ${extraction.unit_rate},
        ${extraction.fixed_charges}, ${extraction.taxes}, ${extraction.arrears},
        ${extraction.confidence}, ${needsReview},
        ${image.mime}, ${image.base64}, ${JSON.stringify({ text: rawText })}
      )
      returning id
    `;

    const billId = Number(row.id);

    for (const [index, line] of extraction.lines.entries()) {
      await tx`
        insert into bill_lines (bill_id, position, label, amount, category)
        values (${billId}, ${index}, ${line.label}, ${line.amount}, ${line.category})
      `;
    }

    return billId;
  });
}

export async function listBills(limit = 30): Promise<Bill[]> {
  const db = getDb();
  if (!db) return [];

  const rows = await db<BillRow[]>`
    select id, provider, currency, consumer_number, amount_due, amount_after_due_date,
           issue_date, due_date, period_start, period_end, units_consumed, units_label,
           unit_rate, fixed_charges, taxes, arrears, confidence, image_mime, created_at
    from bills
    order by coalesce(period_end, issue_date, created_at::date) desc
    limit ${limit}
  `;

  return rows.map((row) => rowToBill(row));
}

export async function getBill(id: number): Promise<Bill | null> {
  const db = getDb();
  if (!db) return null;

  const [row] = await db<BillRow[]>`
    select id, provider, currency, consumer_number, amount_due, amount_after_due_date,
           issue_date, due_date, period_start, period_end, units_consumed, units_label,
           unit_rate, fixed_charges, taxes, arrears, confidence, image_mime, created_at
    from bills
    where id = ${id}
  `;
  if (!row) return null;

  const lineRows = await db<Record<string, unknown>[]>`
    select label, amount, category from bill_lines where bill_id = ${id} order by position
  `;

  const lines: BillLine[] = lineRows.map((line) => ({
    label: String(line.label),
    amount: toNumber(line.amount) ?? 0,
    category: String(line.category) as BillLineCategory,
  }));

  return rowToBill(row, lines);
}

/** The immediately preceding bill for the same provider — the "why did it go up" baseline. */
export async function getPreviousBill(provider: string, bill: Bill): Promise<Bill | null> {
  const db = getDb();
  if (!db) return null;

  const anchor = bill.period_end ?? bill.issue_date;

  const [row] = anchor
    ? await db<BillRow[]>`
        select id, provider, currency, amount_due, units_consumed, units_label,
               taxes, fixed_charges, arrears, period_start, period_end,
               issue_date, due_date, confidence, image_mime, created_at
        from bills
        where provider = ${provider}
          and id <> ${bill.id}
          and coalesce(period_end, issue_date) < ${anchor}
        order by coalesce(period_end, issue_date) desc
        limit 1
      `
    : await db<BillRow[]>`
        select id, provider, currency, amount_due, units_consumed, units_label,
               taxes, fixed_charges, arrears, period_start, period_end,
               issue_date, due_date, confidence, image_mime, created_at
        from bills
        where provider = ${provider} and id < ${bill.id}
        order by id desc
        limit 1
      `;

  return row ? rowToBill(row) : null;
}

export async function getBillImage(
  id: number,
): Promise<{ data: string; mime: string } | null> {
  const db = getDb();
  if (!db) return null;

  const [row] = await db<{ image_data: string | null; image_mime: string | null }[]>`
    select image_data, image_mime from bills where id = ${id}
  `;

  if (!row?.image_data) return null;
  return { data: row.image_data, mime: row.image_mime ?? "image/jpeg" };
}
