import Link from "next/link";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

const links = [
  { key: "overview", href: "/overview", label: "Overview" },
  { key: "bills", href: "/bills", label: "Bills" },
] as const;

export type NavKey = (typeof links)[number]["key"];

export function SiteHeader({ current }: { current?: NavKey }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-5">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-accent text-[13px] font-bold text-on-accent">
            S
          </span>
          <span className="text-sm font-semibold tracking-tight">Settle</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-1.5 transition-colors",
                current === link.key
                  ? "bg-surface font-medium text-foreground shadow-sm ring-1 ring-line"
                  : "text-muted hover:text-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/bills"
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            <Plus className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Add a bill</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
