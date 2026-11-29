import Link from "next/link";
import { ArrowLeft, ReceiptText } from "lucide-react";

import { SiteHeader } from "@/components/site-header";

export default function BillNotFound() {
  return (
    <>
      <SiteHeader current="bills" />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-20 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
          <ReceiptText className="size-5" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          That bill isn&apos;t here
        </h1>
        <p className="mt-1 max-w-xs text-sm text-muted">
          It may have been removed, or the link is wrong.
        </p>
        <Link
          href="/bills"
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium transition-colors hover:border-accent/40"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to your bills
        </Link>
      </main>
    </>
  );
}
