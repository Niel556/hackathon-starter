import { cn } from "@/lib/utils";

const dot: Record<string, string> = {
  LESCO: "bg-amber-600",
  WAPDA: "bg-sky-700",
  SNGPL: "bg-blue-700",
  PTCL: "bg-emerald-700",
};

export function providerDot(provider: string): string {
  return dot[provider] ?? "bg-zinc-500";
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
        "inline-flex items-center gap-1.5 border border-line bg-surface px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em]",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", providerDot(provider))} aria-hidden />
      {provider}
    </span>
  );
}
