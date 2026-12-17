"use client";
import { SidebarTrigger } from "@/components/ui/sidebar";
import NotificationBell from "@/features/notifications/components/notification-bell";
import { PortalSwitcher } from "./portal-switcher";
import { ClinicSwitcher } from "./clinic-switcher";
import HeaderSearch from "./header-search";
import { ThemeToggle } from "./theme-toggle";
import { NavUser } from "./nav-user";
import AttendanceButton from "@/features/team/components/attendance-button";

// Floating header card next to the sidebar (BW Task's site header).
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 flex w-full items-center px-2 pt-2 md:pl-0">
      <div className="bg-card flex h-16 w-full items-center gap-2 rounded-2xl border px-3">
        <SidebarTrigger className="md:hidden" />
        <PortalSwitcher className="hidden sm:grid" />
        <ClinicSwitcher />
        <div className="ml-auto flex w-max items-center gap-2">
          <AttendanceButton />
          <HeaderSearch />
          <NotificationBell />
          <ThemeToggle />
          <NavUser />
        </div>
      </div>
    </header>
  );
}
