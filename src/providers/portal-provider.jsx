"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { PORTALS, sidebarData } from "@/data/routes";

// Clinic / Leads / Communication portal (BW Task's Task / Lead portals). The
// portal decides the sidebar items and the accent colour (html[data-portal]
// in globals.css).
export const PortalContext = createContext({ portal: "clinic", setPortal: () => {} });
export const usePortal = () => useContext(PortalContext);

const portalsOf = (pathname, id) => {
  const normalized = id ? pathname.replace(id, "[id]") : pathname;
  const route = sidebarData.find(
    (r) => r.url === normalized || r.items?.some((i) => i.url === normalized) || (r.url !== "#" && normalized.startsWith(`${r.url}/`)),
  );
  return route?.portals ?? null;
};

export default function PortalProvider({ children }) {
  const pathname = usePathname();
  const { id } = useParams();
  const [portal, setPortal] = useState("clinic");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("portal");
      if (PORTALS.some((p) => p.value === saved)) setPortal(saved);
    } catch {
      // storage unavailable: keep the default
    }
  }, []);

  // Opening a page that only exists in the other portal switches to it.
  useEffect(() => {
    const portals = portalsOf(pathname, id);
    if (portals && !portals.includes(portal)) setPortal(portals[0]);
  }, [pathname, id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.dataset.portal = portal;
    try {
      localStorage.setItem("portal", portal);
    } catch {
      // ignore
    }
  }, [portal]);

  const value = useMemo(() => ({ portal, setPortal }), [portal]);
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
