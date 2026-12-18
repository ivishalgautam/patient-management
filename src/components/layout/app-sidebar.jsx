"use client";
import { useCallback, useEffect, useRef } from "react";
import { BrandMark, BrandWordmark } from "@/components/brand";
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from "@/components/ui/sidebar";
import { NavMain } from "@/components/layout/nav-main";
import { useNavRoutes } from "@/hooks/use-nav-routes";
import { usePortal } from "@/providers/portal-provider";
import { PORTALS } from "@/data/routes";
import { cn } from "@/lib/utils";

// Floating icon rail in the portal colour that expands over the page on
// hover (BW Task's sidebar).
export function AppSidebar(props) {
  const { open, setOpen, isMobile } = useSidebar();
  const routes = useNavRoutes();
  const closeTimer = useRef(null);

  const clear = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const onEnter = useCallback(() => {
    clear();
    if (!open && !isMobile) setOpen(true);
  }, [open, isMobile, setOpen, clear]);
  const onLeave = useCallback(() => {
    clear();
    if (isMobile) return;
    closeTimer.current = setTimeout(() => setOpen(false), 200);
  }, [isMobile, setOpen, clear]);
  useEffect(() => clear, [clear]);

  return (
    <Sidebar variant="floating" collapsible="icon" onMouseEnter={onEnter} onMouseLeave={onLeave} {...props}>
      <SideHeader />
      {/* The menu sits on a brand-green fill (BW Task fills it with the portal colour). */}
      <SidebarContent className="bg-primary text-primary-foreground overflow-x-hidden rounded-2xl">
        <div className="no-scrollbar overflow-y-auto rounded-t-md">
          <NavMain items={routes} />
        </div>
      </SidebarContent>
    </Sidebar>
  );
}

function SideHeader() {
  const { state } = useSidebar();
  const { portal } = usePortal();
  const collapsed = state === "collapsed";
  const portalName = PORTALS.find((p) => p.value === portal)?.title;
  return (
    <SidebarHeader className={cn("z-10 flex h-16 justify-center", collapsed && "items-center")}>
      <div className="flex items-center gap-2.5">
        <span className="bg-brand text-brand-ink flex size-10 shrink-0 items-center justify-center rounded-full shadow-sm">
          <BrandMark className="w-6" />
        </span>
        {!collapsed && (
          <span className="leading-tight">
            <BrandWordmark className="block text-base font-semibold tracking-tight" />
            <span className="text-muted-foreground block text-xs">{portalName} portal</span>
          </span>
        )}
      </div>
    </SidebarHeader>
  );
}
