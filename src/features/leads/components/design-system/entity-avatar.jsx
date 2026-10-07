"use client";
import { cn } from "@/lib/utils";

// Deterministic initials avatar for leads and owners (BW Task design system),
// so "who is this" is scannable on cards, rows and the detail header.
const PALETTE = [
  "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
];

const SIZES = {
  xs: "size-5 text-[9px]",
  sm: "size-7 text-[10px]",
  md: "size-9 text-xs",
  lg: "size-12 text-base",
  xl: "size-20 text-2xl",
};

function hashToIndex(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % PALETTE.length;
}

export function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function EntityAvatar({ name, size = "sm", className }) {
  if (!name) {
    return (
      <span
        aria-hidden
        className={cn(
          "text-muted-foreground/60 bg-muted flex shrink-0 items-center justify-center rounded-full border border-dashed font-semibold",
          SIZES[size],
          className,
        )}
      >
        ?
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold", PALETTE[hashToIndex(name)], SIZES[size], className)}
    >
      {initials(name)}
    </span>
  );
}
