export type BillLineCategory =
  | "usage"
  | "rate"
  | "tax"
  | "fee"
  | "arrears"
  | "other";

export type BillLine = {
  label: string;
  amount: number;
  category: BillLineCategory;
};

/**
 * What we promise the rest of the app. Every nullable field is nullable on
 * purpose: a missing due date rendered as "—" is honest. A guessed one loses the
 * demo when it is wrong on stage.
 */
export type Extraction = {
  provider: string;
  currency: string;
  amount_due: number;
  amount_after_due_date: number | null;
  due_date: string | null;
  issue_date: string | null;
  period_start: string | null;
  period_end: string | null;
  consumer_number: string | null;
  units_consumed: number | null;
  units_label: string | null;
  unit_rate: number | null;
  fixed_charges: number | null;
  taxes: number | null;
  arrears: number | null;
  lines: BillLine[];
  confidence: number;
};

export type Bill = Extraction & {
  id: number;
  image_mime: string;
  created_at: Date;
};

export const KNOWN_PROVIDERS = ["LESCO", "WAPDA", "SNGPL", "PTCL"] as const;
