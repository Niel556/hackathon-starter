import { cn } from "@/lib/utils";

const dot: Record<string, string> = {
  LESCO: "bg-amber-500",
  WAPDA: "bg-sky-500",
  SNGPL: "bg-blue-500",
  PTCL: "bg-emerald-500",
};

export function providerDot(provider: string): string {
  return dot[provider] ?? "bg-zinc-400";
}

export function ProviderBadge({
  provider,
  className,
}: {
  provider: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", providerDot(provider))} aria-hidden />
      {provider}
    </span>
  );
}
