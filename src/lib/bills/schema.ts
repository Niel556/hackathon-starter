import { z } from "zod";

/**
 * Deliberately loose. Models return numbers as strings ("Rs. 12,345"), dates in
 * whatever the bill printed, and occasionally drop a key. Validate the *shape*
 * here, then normalise in `normalize()` — that way one weird field does not cost
 * us a whole extraction.
 */
const loose = z.union([z.string(), z.number(), z.boolean(), z.null()]).optional();

export const RawExtractionSchema = z.object({
  provider: loose,
  currency: loose,
  amount_due: loose,
  amount_after_due_date: loose,
  due_date: loose,
  issue_date: loose,
  period_start: loose,
  period_end: loose,
  consumer_number: loose,
  units_consumed: loose,
  units_label: loose,
  unit_rate: loose,
  fixed_charges: loose,
  taxes: loose,
  arrears: loose,
  lines: z
    .array(z.object({ label: loose, amount: loose, category: loose }))
    .optional(),
  confidence: loose,
});

export type RawExtraction = z.infer<typeof RawExtractionSchema>;
