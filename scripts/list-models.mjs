#!/usr/bin/env node
/**
 * Which models can this key actually use?
 *
 * Model IDs churn fast — Gemini retired gemini-2.5-flash with a routing change
 * and OpenAI renames things constantly. Run this after adding your key:
 *
 *   node scripts/list-models.mjs
 *
 * Then copy the id you want into AI_MODEL in .env.local.
 */
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
else if (existsSync(".env")) process.loadEnvFile(".env");

const key = process.env.OPENAI_API_KEY;
const base = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");

if (!key) {
  console.error("No OPENAI_API_KEY found in .env.local (or .env).");
  process.exit(1);
}

const response = await fetch(`${base}/models`, {
  headers: { authorization: `Bearer ${key}` },
});

if (!response.ok) {
  console.error(`GET ${base}/models -> ${response.status}`);
  console.error((await response.text()).slice(0, 500));
  process.exit(1);
}

const payload = await response.json();
const ids = (payload.data ?? payload.models ?? [])
  .map((model) => model.id ?? model.name)
  .filter(Boolean)
  .sort();

// Gemini's OpenAI-compat layer lists ids as "models/gemini-…" but accepts the
// bare name in chat requests. Compare on the bare form.
const bare = (id) => id.replace(/^models\//, "");

console.log(`\n${ids.length} models available at ${base}\n`);
for (const id of ids) console.log(`  ${id}`);

const current = process.env.AI_MODEL;
if (current) {
  const found = ids.some((id) => bare(id) === bare(current));
  console.log(
    found
      ? `\nAI_MODEL=${current} ✓ available`
      : `\nAI_MODEL=${current} ✗ NOT in this list — pick one above`,
  );
}
