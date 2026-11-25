import type { RawExtraction } from "./schema";
import {
  KNOWN_PROVIDERS,
  type BillLine,
  type BillLineCategory,
  type Extraction,
} from "./types";

export class ExtractionIncompleteError extends Error {
  /** Whatever the model actually returned — the fastest way to debug a bad read. */
  readonly rawText?: string;

  constructor(message: string, rawText?: string) {
    super(message);
    this.name = "ExtractionIncompleteError";
    this.rawText = rawText;
  }
}

const CATEGORIES = new Set<BillLineCategory>([
  "usage",
  "rate",
  "tax",
  "fee",
  "arrears",
  "other",
]);

/** "Rs. 12,345.67" -> 12345.67 ; "" / null / garbage -> null */
function num(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;

  const cleaned = value.replace(/[^0-9.\-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") return null;

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function str(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number") return String(value);
  return null;
}

/**
 * Dates on Pakistani bills are DD/MM/YYYY. Ambiguous dates (both parts <= 12)
 * are read as day-first. This is a deliberate convention, not a guarantee.
 */
function isoDate(value: unknown): string | null {
  const raw = str(value);
  if (!raw) return null;

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const dmy = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/.exec(raw);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return null;
}

function provider(value: unknown): string {
  const raw = str(value);
  if (!raw) return "Unknown";

  const upper = raw.toUpperCase();
  const known = KNOWN_PROVIDERS.find((name) => upper.includes(name));
  if (known) return known;

  return raw.replace(/\s+/g, " ").slice(0, 60);
}

function category(value: unknown): BillLineCategory {
  const raw = str(value)?.toLowerCase() as BillLineCategory | undefined;
  return raw && CATEGORIES.has(raw) ? raw : "other";
}

function confidence(value: unknown): number {
  const parsed = num(value);
  if (parsed === null) return 0.5;
  const normalised = parsed > 1 ? parsed / 100 : parsed;
  return Math.min(1, Math.max(0, normalised));
}

export function normalize(raw: RawExtraction): Extraction {
  const amountDue = num(raw.amount_due);
  if (amountDue === null) {
    throw new ExtractionIncompleteError(
      "No payable amount was found on this document. Retake the photo with the full bill in frame, well lit.",
    );
  }

  const lines: BillLine[] = (raw.lines ?? [])
    .map((line) => ({
      label: str(line.label) ?? "",
      amount: num(line.amount),
      category: category(line.category),
    }))
    .filter((line): line is BillLine => line.amount !== null && line.label.length > 0)
    .slice(0, 40);

  return {
    provider: provider(raw.provider),
    currency: (str(raw.currency) ?? "PKR").toUpperCase().slice(0, 3),
    amount_due: amountDue,
    amount_after_due_date: num(raw.amount_after_due_date),
    due_date: isoDate(raw.due_date),
    issue_date: isoDate(raw.issue_date),
    period_start: isoDate(raw.period_start),
    period_end: isoDate(raw.period_end),
    consumer_number: str(raw.consumer_number)?.slice(0, 40) ?? null,
    units_consumed: num(raw.units_consumed),
    units_label: str(raw.units_label)?.slice(0, 16) ?? null,
    unit_rate: num(raw.unit_rate),
    fixed_charges: num(raw.fixed_charges),
    taxes: num(raw.taxes),
    arrears: num(raw.arrears),
    lines,
    confidence: confidence(raw.confidence),
  };
}
