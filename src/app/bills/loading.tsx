import { SiteHeader } from "@/components/site-header";

export default function Loading() {
  return (
    <>
      <SiteHeader current="bills" />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <div className="h-7 w-40 animate-pulse rounded-md bg-line" />
        <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded-md bg-line" />
        <div className="mt-6 h-44 animate-pulse rounded-2xl border-2 border-dashed border-line" />
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-40 animate-pulse rounded-xl border border-line bg-surface"
            />
          ))}
        </div>
      </main>
    </>
  );
}
