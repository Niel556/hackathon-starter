import { getDb } from "@/lib/db";

export type Note = {
  id: number;
  body: string;
  created_at: Date;
};

/**
 * Plain data-access functions. Keeping queries here (rather than inline in a
 * page) means the same call works from a Server Component, a Server Action,
 * and a Route Handler.
 */
export async function listNotes(limit = 50): Promise<Note[]> {
  const db = getDb();
  if (!db) return [];

  return db<Note[]>`
    select id, body, created_at
    from notes
    order by created_at desc
    limit ${limit}
  `;
}

export async function insertNote(body: string): Promise<void> {
  const db = getDb();
  if (!db) throw new Error("DATABASE_URL is not configured");

  await db`insert into notes (body) values (${body})`;
}

export async function removeNote(id: number): Promise<void> {
  const db = getDb();
  if (!db) throw new Error("DATABASE_URL is not configured");

  await db`delete from notes where id = ${id}`;
}
