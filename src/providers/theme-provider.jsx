"use client";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Light / dark / system theme (class on <html>), as in BW Task.
export function ThemeProvider({ children, ...props }) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
