"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDb } from "@/lib/db";
import { insertNote, removeNote } from "@/lib/notes";

/**
 * Server Actions are reachable by anyone who can send a POST request, not just
 * through your UI. Always validate input and check authorization *inside* the
 * action. (docs/COOKBOOK.md → "Gating a page behind login")
 */

const NoteInput = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write something first.")
    .max(500, "Keep it under 500 characters."),
});

export type NoteActionState = { ok: boolean; message: string };

export async function addNote(
  _previous: NoteActionState,
  formData: FormData,
): Promise<NoteActionState> {
  if (!getDb()) {
    return { ok: false, message: "Set DATABASE_URL in .env.local — see docs/COOKBOOK.md." };
  }

  const parsed = NoteInput.safeParse({ body: formData.get("body") });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    await insertNote(parsed.data.body);
  } catch (error) {
    console.error("addNote failed", error);
    return { ok: false, message: "Could not save. Is the `notes` table created?" };
  }

  revalidatePath("/dashboard");
  return { ok: true, message: "Saved." };
}

export async function deleteNote(id: number): Promise<void> {
  if (!getDb()) return;
  await removeNote(id);
  revalidatePath("/dashboard");
}
