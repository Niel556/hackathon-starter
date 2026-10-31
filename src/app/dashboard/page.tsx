import Link from "next/link";

import { getDb } from "@/lib/db";
import { listNotes } from "@/lib/notes";

import { deleteNote } from "./actions";
import { NoteForm } from "./note-form";

/**
 * Without this, Next prerenders the page at build time and your data looks
 * frozen in production while working fine in dev. Any page that reads the
 * database per-request should be dynamic. Cheaper alternative for most pages:
 * just remove this line and let Server Actions + revalidatePath keep them fresh.
 */
export const dynamic = "force-dynamic";

/**
 * The "vertical slice": a page that reads the database, a form that writes to
 * it, and a Server Action that revalidates. Every hackathon feature is this
 * shape — copy it for your own tables.
 */
export default async function DashboardPage() {
  const hasDatabase = Boolean(getDb());
  const notes = await listNotes();

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Back
      </Link>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        A working read/write loop against Postgres.
      </p>

      {hasDatabase ? (
        <div className="mt-8 space-y-6">
          <NoteForm />

          <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {notes.length === 0 ? (
              <li className="p-6 text-sm text-zinc-500">No notes yet. Add one above.</li>
            ) : (
              notes.map((note) => (
                <li key={note.id} className="flex items-center gap-3 p-4">
                  <span className="flex-1 text-sm">{note.body}</span>
                  <form action={deleteNote.bind(null, note.id)}>
                    <button
                      type="submit"
                      className="text-xs text-zinc-500 hover:text-red-600"
                      aria-label={`Delete note ${note.body}`}
                    >
                      Delete
                    </button>
                  </form>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-zinc-300 p-6 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          <p className="font-medium text-zinc-900 dark:text-zinc-100">Database not configured</p>
          <p className="mt-2">
            Create a Postgres database, put its URL in <code>.env.local</code> as{" "}
            <code>DATABASE_URL</code>, and run <code>db/schema.sql</code>. Full steps in{" "}
            <code>docs/COOKBOOK.md</code>.
          </p>
        </div>
      )}
    </main>
  );
}
