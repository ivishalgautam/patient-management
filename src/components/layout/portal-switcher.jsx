"use client";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { Magnet, MessagesSquare, Stethoscope } from "lucide-react";
import { PORTALS } from "@/data/routes";
import { usePortal } from "@/providers/portal-provider";
import { useNavRoutes, useUserPortals } from "@/hooks/use-nav-routes";
import { cn } from "@/lib/utils";

const ICONS = { clinic: Stethoscope, leads: Magnet, communication: MessagesSquare };

// Portal switcher in the header. Switching cross-fades the portal colour and
// opens the portal's first page.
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

  // Separate round buttons with no track (BW Task's switcher): inactive
  // portals are icon-only, like the header's other round buttons; the active
  // one is filled with its name.
  return (
    <nav aria-label="Switch portal" className={cn("flex items-center gap-1.5", className)}>
      {portals.map((item) => {
        const active = item.value === portal;
        const Icon = ICONS[item.value];
        return (
          <button
            key={item.value}
            type="button"
            aria-current={active ? "page" : undefined}
            aria-label={item.title}
            title={active ? undefined : item.title}
            onClick={() => switchTo(item.value)}
            className={cn(
              "focus-visible:ring-ring flex h-10 shrink-0 items-center justify-center gap-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-300 outline-none focus-visible:ring-2 motion-reduce:transition-none",
              active
                ? "bg-primary text-primary-foreground px-4 shadow-sm"
                : "bg-secondary text-foreground hover:bg-accent w-10 shadow-xs dark:shadow-none",
            )}
          >
            {Icon && <Icon className="size-4.25 shrink-0" />}
            {active && <span>{item.title}</span>}
          </button>
        );
      })}
    </nav>
  );
}
