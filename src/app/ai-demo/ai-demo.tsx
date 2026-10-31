"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function AiDemo() {
  const [prompt, setPrompt] = useState("Explain a Next.js Server Action in one sentence.");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setOutput("");

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: prompt }] }),
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => ({ error: "Request failed" }));
        setOutput(problem.error ?? "Request failed");
        return;
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((previous) => previous + decoder.decode(value, { stream: true }));
      }
    } catch (error) {
      setOutput(error instanceof Error ? error.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <textarea
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        rows={3}
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900"
      />
      <Button onClick={run} disabled={busy || prompt.trim().length === 0}>
        {busy ? "Streaming…" : "Send"}
      </Button>
      <pre className="min-h-16 whitespace-pre-wrap rounded-lg bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
        {output || "Output appears here, token by token."}
      </pre>
    </div>
  );
}
