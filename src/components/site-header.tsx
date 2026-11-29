import Link from "next/link";
import { Plus } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { key: "overview", href: "/overview", label: "Overview" },
  { key: "bills", href: "/bills", label: "Bills" },
] as const;

export type NavKey = (typeof links)[number]["key"];

export function SiteHeader({ current }: { current?: NavKey }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-4 px-5">
        <Link
          href="/"
          className="group flex shrink-0 items-baseline gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <span className="font-display text-2xl leading-none tracking-tight">Settle</span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-muted sm:inline">
            bills, explained
          </span>
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              className={cn(
                "border-b-2 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors",
                current === link.key
                  ? "border-accent text-foreground"
                  : "border-transparent text-muted hover:border-line hover:text-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/bills"
            className="inline-flex items-center gap-1.5 rounded-sm border border-accent bg-transparent px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-accent transition-colors hover:bg-accent hover:text-on-accent"
          >
            <Plus className="size-3" aria-hidden />
            <span className="hidden sm:inline">Add a bill</span>
            <span className="sm:hidden">Add</span>
          </Link>

          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
