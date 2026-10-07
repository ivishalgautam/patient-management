"use client";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// Light/dark switch with a cross-fade (view transition) where supported.
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <span className="size-10" aria-hidden />;

  const next = resolvedTheme === "dark" ? "light" : "dark";
  const toggle = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) return setTheme(next);
    document.startViewTransition(() => setTheme(next));
  };

  return (
    <Button variant="secondary" size="icon" className="size-10 rounded-full" onClick={toggle}>
      {resolvedTheme === "dark" ? <Sun /> : <Moon />}
      <span className="sr-only">Switch to {next} theme</span>
    </Button>
  );
}
