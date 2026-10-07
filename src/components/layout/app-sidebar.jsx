"use client";

import * as React from "react";

import { NavMain } from "@/components/layout/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { sidebarData } from "@/data/routes";
import { MainContext } from "@/providers/auth-provider";
import { NavUser } from "@/components/layout/nav-user";
import { ClinicSwitcher } from "@/components/layout/clinic-switcher";
import { Skeleton } from "@/components/ui/skeleton";
import { ClinicContext } from "@/providers/clinic-provider";

export function AppSidebar({ ...props }) {
  const { user, isUserLoading } = React.useContext(MainContext);
  const { clinics, isClinicLoading } = React.useContext(ClinicContext);

  const filteredRoutes = sidebarData
    .filter((route) => route.roles.includes(user?.role))
    .map((item) => {
      return {
        ...item,
        items: item.items.filter(
          (item) => item.roles.includes(user?.role) && item.isVisible,
        ),
      };
    });

  if (isUserLoading)
    return (
      <Skeleton className={"z-10 h-screen w-(--sidebar-width) bg-gray-300"} />
    );

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        {user?.role === "admin" ? (
          ""
        ) : isClinicLoading ? (
          <Skeleton className={"h-12 bg-gray-800"}></Skeleton>
        ) : clinics ? (
          <ClinicSwitcher clinics={clinics} />
        ) : null}
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filteredRoutes} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
