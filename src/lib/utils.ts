import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional classes and resolve Tailwind conflicts in one call. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
