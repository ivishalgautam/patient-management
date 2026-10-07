"use client";

import { Button } from "@/components/ui/button";

// Shown when a page throws while rendering.
export default function Error({ reset }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <h2 className="text-xl font-semibold">Something went wrong</h2>
      <p className="text-muted-foreground text-sm">Please try again. If it keeps happening, contact support.</p>
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
