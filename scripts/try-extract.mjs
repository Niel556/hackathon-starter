#!/usr/bin/env node
/**
 * Run a bill through the real extraction pipeline without touching the database.
 *
 *   npm run dev                      # in one terminal
 *   node scripts/try-extract.mjs path/to/bill.jpg
 *
 * Prints the parsed fields, the model's raw text, and how long it took — which
 * is exactly what you need to tune the prompt against real bills.
 */
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const file = process.argv[2];
if (!file) {
  console.error("usage: node scripts/try-extract.mjs <image.jpg|png|webp>");
  process.exit(1);
}

const MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".heic": "image/heic",
};

const mime = MIME[extname(file).toLowerCase()];
if (!mime) {
  console.error(`Unsupported extension: ${extname(file)}`);
  process.exit(1);
}

const bytes = await readFile(file);
const image = `data:${mime};base64,${bytes.toString("base64")}`;

const base = process.env.APP_URL ?? "http://localhost:3000";
const response = await fetch(`${base}/api/dev/extract`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ image }),
});

const payload = await response.json();

if (!response.ok) {
  console.error(`HTTP ${response.status}`);
  console.error(payload.error ?? payload);
  process.exit(1);
}

console.log(`\n${file} — ${(bytes.length / 1024).toFixed(0)} KB — ${payload.ms} ms — ${payload.attempts} attempt(s)\n`);
console.log(JSON.stringify(payload.extraction, null, 2));

console.log("\n--- raw model output ---\n");
console.log(payload.rawText);
