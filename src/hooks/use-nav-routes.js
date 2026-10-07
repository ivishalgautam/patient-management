"use client";
import { useContext, useMemo } from "react";
import { sidebarData } from "@/data/routes";
import { MainContext } from "@/providers/auth-provider";
import { usePortal } from "@/providers/portal-provider";

// Sidebar / search routes the signed-in user can open in the current
// portal (or in every portal with { allPortals: true }).
export function useNavRoutes({ allPortals = false } = {}) {
  const { user } = useContext(MainContext) ?? {};
  const { portal } = usePortal();
  return useMemo(
    () =>
      sidebarData
        .filter((r) => r.isVisible && r.roles.includes(user?.role))
        .filter((r) => allPortals || !r.portals || r.portals.includes(portal))
        .map((r) => ({ ...r, items: (r.items ?? []).filter((i) => i.isVisible && i.roles.includes(user?.role)) })),
    [user?.role, portal, allPortals],
  );
}

// Portals this user has at least one page in (the switcher hides otherwise).
export function useUserPortals() {
  const { user } = useContext(MainContext) ?? {};
  return useMemo(() => {
    const set = new Set();
    for (const r of sidebarData) {
      if (r.isVisible && r.roles.includes(user?.role)) (r.portals ?? ["clinic"]).forEach((p) => set.add(p));
    }
    return [...set];
  }, [user?.role]);
}
