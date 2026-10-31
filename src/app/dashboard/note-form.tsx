"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addNote, type NoteActionState } from "./actions";

const initialState: NoteActionState = { ok: false, message: "" };

export function NoteForm() {
  const [state, formAction, pending] = useActionState(addNote, initialState);

  return (
    <form action={formAction} className="flex gap-2">
      <Input
        name="body"
        placeholder="Add a note…"
        maxLength={500}
        aria-label="Note body"
        disabled={pending}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Add"}
      </Button>
      {state.message ? (
        <p
          role="status"
          className={state.ok ? "sr-only" : "text-sm text-red-600"}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
