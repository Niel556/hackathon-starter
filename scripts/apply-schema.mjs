#!/usr/bin/env node
/**
 * Apply db/schema.sql to whatever DATABASE_URL points at.
 *
 *   DATABASE_URL="postgres://..." node scripts/apply-schema.mjs
 *
 * Every statement is idempotent (create table if not exists), so running it
 * twice is safe. Useful when there is no psql on the machine — which is the
 * normal case on a fresh laptop or a CI runner.
 */
import { existsSync, readFileSync } from "node:fs";
import postgres from "postgres";

// Works from the repo root without exporting anything by hand.
if (!process.env.DATABASE_URL) {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  else if (existsSync(".env")) process.loadEnvFile(".env");
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");

const sql = postgres(url, {
  prepare: false, // required by pooled connections (Neon, Supabase)
  max: 1,
  ssl: url.includes("localhost") || url.includes("127.0.0.1") ? undefined : "require",
  onnotice: () => {},
});

try {
  await sql.unsafe(schema);

  const tables = await sql`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
    order by table_name
  `;

  console.log("tables:", tables.map((row) => row.table_name).join(", "));
} catch (error) {
  console.error("Schema failed:", error.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
