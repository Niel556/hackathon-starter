import Link from "next/link";

import { AiDemo } from "./ai-demo";

export const metadata = { title: "AI demo" };

export default function AiDemoPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Back
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Streaming AI demo</h1>
      <p className="mt-1 mb-8 text-sm text-zinc-600 dark:text-zinc-400">
        Calls <code>/api/ai</code>, which streams from any OpenAI-compatible endpoint.
      </p>
      <AiDemo />
    </main>
  );
}
