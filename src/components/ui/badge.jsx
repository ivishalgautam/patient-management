import * as React from "react";
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Tinted badges (BW Task's design system): a soft fill and border in the
// variant colour, readable in light and dark themes.
const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring",
  {
    variants: {
      variant: {
        default: "border-[var(--primary-border)] bg-[var(--primary-subtle)] text-primary",
        solid: "border-transparent bg-primary text-primary-foreground hover:bg-primary/85",
        secondary: "border-border bg-muted text-foreground",
        outline: "border-border text-foreground",
        success: "border-[var(--success-border)] bg-[var(--success-subtle)] text-emerald-700 dark:text-emerald-300",
        warning: "border-[var(--warning-border)] bg-[var(--warning-subtle)] text-amber-700 dark:text-amber-300",
        info: "border-[var(--info-border)] bg-[var(--info-subtle)] text-sky-700 dark:text-sky-300",
        destructive: "border-[var(--danger-border)] bg-[var(--danger-subtle)] text-red-700 dark:text-red-300",
        disabled: "border-border bg-muted text-muted-foreground pointer-events-none",
        doctor: "border-[var(--success-border)] bg-[var(--success-subtle)] text-emerald-700 dark:text-emerald-300",
        patient: "border-[var(--warning-border)] bg-[var(--warning-subtle)] text-amber-700 dark:text-amber-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({ className, variant, ...props }) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
