"use client";
import React, { useEffect } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { sidebarData } from "@/data/routes";
import { isPublicPath } from "@/data/public-routes";
import Context from "@/providers/auth-provider";
import ClinicContextProvider from "@/providers/clinic-provider";
import PortalProvider from "@/providers/portal-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SiteHeader } from "@/components/layout/site-header";

const allRoutes = [
  ...sidebarData.map((item) => ({ url: item.url, roles: item.roles })),
  ...sidebarData.flatMap((item) => item.items?.map((sub) => ({ url: sub.url, roles: sub.roles })) ?? []),
];

export default function Layout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { id } = useParams();

  // Client-side role check (the API enforces permissions regardless).
  useEffect(() => {
    if (isPublicPath(pathname)) return;
    let currentUser = null;
    try {
      currentUser = JSON.parse(localStorage.getItem("user"));
    } catch {
      currentUser = null;
    }
    if (!currentUser) return router.replace("/");
    const route = allRoutes.find((r) => r.url === pathname.replace(id, "[id]") && r.roles.includes(currentUser.role));
    if (!route) router.replace("/unauthorized");
  }, [pathname, id, router]);

  if (isPublicPath(pathname)) return children;

  return (
    <Context>
      <ClinicContextProvider>
        <PortalProvider>
          <SidebarProvider defaultOpen={false} className="h-svh overflow-hidden">
            <AppSidebar />
            <SidebarInset className="min-w-0 bg-transparent">
              <SiteHeader />
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
            </SidebarInset>
          </SidebarProvider>
        </PortalProvider>
      </ClinicContextProvider>
    </Context>
  );
}
