"use client";
import { useContext } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Monitor, Moon, MonitorSmartphone, Sun, UserRound } from "lucide-react";
import { toast } from "@/lib/toast";
import { logoutEverywhere } from "@/services/team-service";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MainContext } from "@/providers/auth-provider";
import { logout } from "@/utils/http";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

// Header user menu: who's signed in, profile, theme and sign out.
export function NavUser() {
  const { user } = useContext(MainContext) ?? {};
  const router = useRouter();
  const { setTheme } = useTheme();
  const name = user?.fullname || user?.username || "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="focus-visible:ring-ring rounded-full outline-none focus-visible:ring-2"
          aria-label={`Account menu${name ? ` for ${name}` : ""}`}
        >
          <Avatar className="size-10">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
              {initials(name) || <UserRound className="size-4" />}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-60 rounded-xl">
        <DropdownMenuLabel className="font-normal">
          <div className="grid text-sm leading-tight">
            <span className="truncate font-medium capitalize">{name}</span>
            <span className="text-muted-foreground truncate text-xs">{user?.email || user?.username}</span>
            <span className="text-muted-foreground mt-1 text-xs capitalize">{user?.role}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserRound /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun className="dark:hidden" />
            <Moon className="hidden dark:block" />
            <span>Theme</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem onClick={() => setTheme("light")}>
              <Sun /> Light
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("dark")}>
              <Moon /> Dark
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("system")}>
              <Monitor /> System
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await logout();
            router.replace("/");
          }}
        >
          <LogOut /> Log out
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={async () => {
            try {
              await logoutEverywhere();
            } catch {
              return toast.error("Couldn't sign out other devices. Try again.");
            }
            await logout();
            router.replace("/");
          }}
        >
          <MonitorSmartphone /> Log out on all devices
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
