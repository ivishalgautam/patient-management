"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useNavRoutes } from "@/hooks/use-nav-routes";
import { PORTALS } from "@/data/routes";
import { usePortal } from "@/providers/portal-provider";

// Keep a page only when every typed word appears in its name or group.
const matchWords = (value, search) =>
  search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => value.toLowerCase().includes(word))
    ? 1
    : 0;

// Header search: a command menu over every page the user can open, in both
// portals. Opens from the button or with Ctrl/⌘ + K.
export default function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const routes = useNavRoutes({ allPortals: true });
  const { setPortal } = usePortal();

  const groups = useMemo(() => {
    const byGroup = new Map();
    for (const route of routes) {
      const portal = route.portals?.length === 1 ? PORTALS.find((p) => p.value === route.portals[0])?.title : null;
      const heading = portal ? `${portal} · ${route.group ?? "Pages"}` : route.group ?? "Pages";
      const pages = [
        ...(route.url !== "#" ? [{ label: route.title, url: route.url, icon: route.icon, portals: route.portals }] : []),
        ...route.items.map((item) => ({ label: `${route.title} › ${item.title}`, url: item.url, icon: route.icon, portals: route.portals })),
      ];
      byGroup.set(heading, [...(byGroup.get(heading) ?? []), ...pages]);
    }
    return [...byGroup.entries()];
  }, [routes]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const goTo = (page) => {
    setOpen(false);
    if (page.portals?.length === 1) setPortal(page.portals[0]);
    router.push(page.url);
  };

  return (
    <>
      <Button type="button" variant="secondary" size="icon" className="size-10 rounded-full" onClick={() => setOpen(true)}>
        <Search className="size-4" />
        <span className="sr-only">Search pages (Ctrl+K)</span>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search" description="Search for a page to open" filter={matchWords}>
        <CommandInput placeholder="Search pages..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {groups.map(([heading, pages]) => (
            <CommandGroup key={heading} heading={heading}>
              {pages.map((page) => {
                const Icon = page.icon;
                return (
                  <CommandItem key={`${page.label}-${page.url}`} value={`${heading} ${page.label}`} onSelect={() => goTo(page)}>
                    {Icon && <Icon />}
                    <span>{page.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
