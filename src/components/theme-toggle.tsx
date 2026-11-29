"use client";

import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

const STORAGE_KEY = "settle-theme";

function apply(next: "light" | "dark") {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Private browsing etc. — the attribute still switches for this session.
  }
}

export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const current =
      document.documentElement.dataset.theme ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    apply(current === "dark" ? "light" : "dark");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={cn(
        "grid size-9 shrink-0 place-items-center border border-line bg-surface text-muted transition-colors hover:border-accent/40 hover:text-foreground",
        className,
      )}
    >
      {/* The icon follows the data-theme attribute via CSS, so the server and
          client render the same thing and there is no hydration mismatch. */}
      <Sun className="theme-icon-sun size-4" aria-hidden />
      <Moon className="theme-icon-moon size-4" aria-hidden />
    </button>
  );
}
