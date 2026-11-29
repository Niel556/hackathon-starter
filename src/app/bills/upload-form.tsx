"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AlertTriangle, Camera, Lock, ScanLine, X } from "lucide-react";

import { cn } from "@/lib/utils";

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
  const [dragging, setDragging] = useState(false);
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
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!busy) void handleFile(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
          busy
            ? "cursor-wait border-line bg-surface"
            : dragging
              ? "border-accent bg-accent-soft"
              : "border-line bg-surface hover:border-accent/50 hover:bg-accent-soft/40",
        )}
      >
        {busy ? (
          <>
            <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
              <ScanLine className="size-5 animate-pulse" aria-hidden />
            </span>
            <span className="font-medium">
              {phase === "reading" ? "Preparing the photo…" : "Reading the bill…"}
            </span>
            <span className="text-xs text-muted">usually 3–8 seconds</span>
            <span className="mt-1 h-1 w-40 overflow-hidden rounded-full bg-line">
              <span className="block h-full w-1/2 animate-pulse rounded-full bg-accent" />
            </span>
          </>
        ) : (
          <>
            <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
              <Camera className="size-5" aria-hidden />
            </span>
            <span className="font-medium">Add a bill</span>
            <span className="text-sm text-muted">
              Drop a photo here, or tap to take one
            </span>
            <span className="text-xs text-muted">
              LESCO · WAPDA · SNGPL · PTCL — photo or screenshot
            </span>
          </>
        )}
      </label>

      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted">
        <Lock className="size-3" aria-hidden />
        Your bill is stored only in your own database.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-soft p-3.5 text-sm text-danger"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="flex-1">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium underline underline-offset-2"
            >
              <X className="size-3" aria-hidden />
              Dismiss
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
