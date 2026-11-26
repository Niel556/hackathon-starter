"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Downscale before upload. A 6 MB phone photo costs ~10 s of model latency and
 * hits provider size limits; at 1600 px / 0.82 quality a bill is still perfectly
 * legible at ~300 KB.
 */
async function compress(file: File, maxWidth = 1600, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image.");

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  return canvas.toDataURL("image/jpeg", quality);
}

type Phase = "idle" | "reading" | "uploading";

export function UploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPhase("reading");

    try {
      const dataUrl = await compress(file);
      setPhase("uploading");

      // Never let the UI spin indefinitely if the provider stalls.
      const response = await fetch("/api/bills", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
        signal: AbortSignal.timeout(90_000),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(payload.error ?? "Could not read this bill.");
        return;
      }

      router.push(`/bills/${payload.id}`);
    } catch (cause) {
      setError(
        cause instanceof DOMException && cause.name === "TimeoutError"
          ? "The reader took too long. Try again — it usually works on the second attempt."
          : cause instanceof Error
            ? cause.message
            : "Could not read that file. Try a JPEG or PNG photo.",
      );
    } finally {
      setPhase("idle");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const busy = phase !== "idle";

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        id="bill-upload"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      <label
        htmlFor="bill-upload"
        className={
          busy
            ? "flex h-40 cursor-wait flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 text-sm text-zinc-500 dark:border-zinc-700"
            : "flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 text-sm text-zinc-600 transition-colors hover:border-blue-500 hover:bg-blue-50/50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-blue-950/20"
        }
      >
        {busy ? (
          <>
            <span className="size-5 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" />
            <span>
              {phase === "reading" ? "Preparing the photo…" : "Reading the bill…"}
            </span>
            <span className="text-xs text-zinc-400">usually 3–8 seconds</span>
          </>
        ) : (
          <>
            <span className="text-2xl">＋</span>
            <span className="font-medium">Add a bill</span>
            <span className="text-xs text-zinc-400">
              LESCO · WAPDA · SNGPL · PTCL — photo or screenshot
            </span>
          </>
        )}
      </label>

      {error ? (
        <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
          <button
            type="button"
            onClick={() => setError(null)}
            className="mt-2 block text-xs underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {busy ? (
        <Button variant="ghost" className="mt-2 w-full" disabled>
          Working…
        </Button>
      ) : null}
    </div>
  );
}
