import { SiteHeader } from "@/components/site-header";

export default function Loading() {
  return (
    <>
      <SiteHeader current="overview" />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <div className="h-7 w-36 animate-pulse rounded-md bg-line" />
        <div className="mt-2 h-4 w-56 animate-pulse rounded-md bg-line" />
        <div className="mt-5 flex gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-7 w-28 animate-pulse rounded-full bg-line" />
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-surface sm:col-span-2" />
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-xl border border-line bg-surface"
            />
          ))}
        </div>
        <div className="mt-8 h-64 animate-pulse rounded-2xl border border-line bg-surface" />
      </main>
    </>
  );
}
