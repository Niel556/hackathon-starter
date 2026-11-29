import { SiteHeader } from "@/components/site-header";

export default function Loading() {
  return (
    <>
      <SiteHeader current="bills" />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <div className="h-4 w-24 animate-pulse rounded bg-line" />
        <div className="mt-6 h-5 w-24 animate-pulse rounded-full bg-line" />
        <div className="mt-3 h-8 w-48 animate-pulse rounded-md bg-line" />
        <div className="mt-2 h-4 w-64 max-w-full animate-pulse rounded-md bg-line" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-40 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
        <div className="mt-8 h-32 animate-pulse rounded-xl border border-line bg-surface" />
        <div className="mt-8 h-48 animate-pulse rounded-xl border border-line bg-surface" />
      </main>
    </>
  );
}
