/**
 * One place to read configuration.
 *
 * Rules:
 *  - Server-only. Never import this from a component with "use client".
 *  - `NEXT_PUBLIC_*` values must be read with literal syntax
 *    (`process.env.NEXT_PUBLIC_FOO`), never `process.env[name]`, or the
 *    Next.js compiler cannot inline them into the browser bundle.
 *  - Missing keys are not an error here. Features check `configured` and
 *    degrade politely, so the app still runs on a fresh clone.
 */

function list(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "",
  aiApiKey: process.env.OPENAI_API_KEY ?? "",
  aiBaseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  aiModel: process.env.AI_MODEL ?? "gpt-4o-mini",
  /** Comma-separated models tried in order when the primary is overloaded. */
  aiFallbacks: list(process.env.AI_MODEL_FALLBACKS),
} as const;

export const configured = {
  database: env.databaseUrl.length > 0,
  ai: env.aiApiKey.length > 0,
} as const;
