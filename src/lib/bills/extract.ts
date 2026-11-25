import { chat, extractJsonBlock, imagePart, type ChatMessage } from "@/lib/ai";

import { ExtractionIncompleteError, normalize } from "./normalize";
import { RawExtractionSchema } from "./schema";
import type { Extraction } from "./types";

/**
 * Domain knowledge is the product here. A generic "extract this bill" prompt
 * produces a generic result; naming the actual charge lines on Pakistani bills
 * is what makes the output usable.
 */
const SYSTEM_PROMPT = `You extract structured data from Pakistani utility bills.

Providers you will see: LESCO and WAPDA (electricity), SNGPL (gas), PTCL
(landline / broadband / PTCL fibre), and similar.

Rules — follow them exactly:
- Output ONLY a JSON object. No prose, no markdown fences, no commentary.
- NEVER invent or estimate a value. If a field is not printed, use null.
- Amounts are Pakistani Rupees. Strip "Rs.", commas and spaces; emit a plain
  number such as 12345.67.
- Pakistani bills print dates as DD/MM/YYYY or DD-MM-YYYY. Convert every date to
  ISO YYYY-MM-DD. When ambiguous, assume day-first.
- "Amount payable within due date" -> amount_due.
  "Amount payable after due date" -> amount_after_due_date.
- Arrears / previous balance are NOT part of amount_due unless the bill has
  added them into the total. Put them in arrears and also in lines.
- If the bill prints a billing month (e.g. "Bill Month: OCT-2026") but no explicit
  from/to reading dates, set period_start to the first day and period_end to the
  last day of that month.
- units_consumed: kWh for electricity, MMBTU (or HM3) for gas. Put the printed
  unit string in units_label.
- unit_rate: the per-unit tariff actually applied, if the bill prints it.
- fixed_charges: meter rent, service charges, line rent.
- taxes: GST, income tax, electricity duty, TV fee, withholding tax — the sum.
- lines: every printed charge line, category one of
  usage | rate | tax | fee | arrears | other. Keep the label exactly as printed.
- confidence: 0 to 1, your honest estimate that these numbers are correct.

JSON shape:
{
  "provider": string,
  "currency": "PKR",
  "consumer_number": string | null,
  "amount_due": number,
  "amount_after_due_date": number | null,
  "issue_date": string | null,
  "due_date": string | null,
  "period_start": string | null,
  "period_end": string | null,
  "units_consumed": number | null,
  "units_label": string | null,
  "unit_rate": number | null,
  "fixed_charges": number | null,
  "taxes": number | null,
  "arrears": number | null,
  "lines": [{ "label": string, "amount": number, "category": string }],
  "confidence": number
}`;

export type ExtractResult = {
  extraction: Extraction;
  rawText: string;
  attempts: number;
};

/**
 * Extract, then validate, then retry exactly once with the validation error fed
 * back to the model. After that, fail loudly — a silently wrong number is worse
 * than a visible error on stage.
 */
export async function extractBill(
  bytes: Uint8Array,
  mime: string,
): Promise<ExtractResult> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: [imagePart(bytes, mime), { type: "text", text: "Extract this bill." }],
    },
  ];

  let lastError = "Unknown extraction failure";
  let rawText = "";

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    // Gemini 3+ always thinks; thinking tokens count against max_tokens,
    // so a tight budget truncates the JSON mid-array.
    rawText = await chat(messages, { maxTokens: 4096, reasoningEffort: "low" });

    const json = extractJsonBlock(rawText);
    if (!json) {
      lastError = "Response contained no JSON object.";
      messages.push(
        { role: "assistant", content: rawText },
        { role: "user", content: "That was not JSON. Return only the JSON object." },
      );
      continue;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch (error) {
      lastError = `Invalid JSON: ${(error as Error).message}`;
      messages.push(
        { role: "assistant", content: rawText },
        { role: "user", content: "That JSON did not parse. Return valid JSON only." },
      );
      continue;
    }

    const validation = RawExtractionSchema.safeParse(parsed);
    if (!validation.success) {
      lastError = validation.error.issues
        .slice(0, 3)
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      messages.push(
        { role: "assistant", content: rawText },
        {
          role: "user",
          content: `That object failed validation (${lastError}). Return only JSON matching the shape.`,
        },
      );
      continue;
    }

    return {
      extraction: normalize(validation.data),
      rawText,
      attempts: attempt,
    };
  }

  throw new ExtractionIncompleteError(`Could not read this document. ${lastError}`, rawText);
}

export { ExtractionIncompleteError };
