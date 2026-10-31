import postgres from "postgres";

import { env } from "@/lib/env";

export type Sql = ReturnType<typeof postgres>;

/**
 * Next.js hot-reloads modules in development, which would otherwise create a
 * new connection pool on every edit and exhaust the database. Stash the
 * client on globalThis so it survives reloads.
 */
const globalForDb = globalThis as unknown as { __sql?: Sql };

/** Returns a pooled client, or `null` when DATABASE_URL is not set. */
export function getDb(): Sql | null {
  if (!env.databaseUrl) return null;

  if (!globalForDb.__sql) {
    globalForDb.__sql = postgres(env.databaseUrl, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      // Required when talking through a transaction-mode pooler
      // (Supabase :6543, Neon -pooler). Harmless against a direct connection.
      prepare: false,
    });
  }

  return globalForDb.__sql;
}
