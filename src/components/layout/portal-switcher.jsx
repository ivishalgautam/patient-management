"use client";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { Magnet, MessagesSquare, Stethoscope } from "lucide-react";
import { PORTALS } from "@/data/routes";
import { usePortal } from "@/providers/portal-provider";
import { useNavRoutes, useUserPortals } from "@/hooks/use-nav-routes";
import { cn } from "@/lib/utils";

const ICONS = { clinic: Stethoscope, leads: Magnet, communication: MessagesSquare };

// Segmented control in the header, one segment per portal (BW Task's
// portal switcher). Switching cross-fades the portal colour and opens the
// portal's first page.
export function PortalSwitcher({ className }) {
  const { portal, setPortal } = usePortal();
  const router = useRouter();
  const available = useUserPortals();
  const allRoutes = useNavRoutes({ allPortals: true });
  const portals = PORTALS.filter((p) => available.includes(p.value));
  if (portals.length < 2) return null;

  const firstPage = (value) => {
    const route = allRoutes.find((r) => r.portals?.includes(value));
    return route ? (route.url !== "#" ? route.url : route.items[0]?.url) : null;
  };

  const switchTo = (value) => {
    if (value === portal) return;
    const apply = () => {
      document.documentElement.dataset.portal = value;
      flushSync(() => setPortal(value));
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) apply();
    else document.startViewTransition(apply);
    const url = firstPage(value);
    if (url) router.push(url);
  };

  const activeIndex = Math.max(
    portals.findIndex((p) => p.value === portal),
    0,
  );

  return (
    <nav
      aria-label="Switch portal"
      className={cn("bg-background relative grid h-11 items-center rounded-full p-1", className)}
      style={{ gridTemplateColumns: `repeat(${portals.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="bg-primary absolute inset-y-1 left-1 rounded-full shadow-sm transition-transform duration-300 ease-out"
        style={{ width: `calc((100% - 0.5rem) / ${portals.length})`, transform: `translateX(${activeIndex * 100}%)` }}
      />
      {portals.map((item) => {
        const active = item.value === portal;
        const Icon = ICONS[item.value];
        return (
          <button
            key={item.value}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => switchTo(item.value)}
            className={cn(
              "focus-visible:ring-ring relative z-10 flex h-9 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 sm:px-6",
              active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {Icon && <Icon className="size-4 shrink-0" />}
            {item.title}
          </button>
        );
      })}
    </nav>
  );
}
