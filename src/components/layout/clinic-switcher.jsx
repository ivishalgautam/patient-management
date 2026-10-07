"use client";
import { useContext } from "react";
import { Check, ChevronsUpDown, Stethoscope } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ClinicContext } from "@/providers/clinic-provider";
import { MainContext } from "@/providers/auth-provider";

// Header pill for the clinic you're working in (doctors and staff).
export function ClinicSwitcher() {
  const { user } = useContext(MainContext) ?? {};
  const { clinic, setClinic, clinics } = useContext(ClinicContext) ?? {};
  if (!["doctor", "staff"].includes(user?.role) || !clinics?.length) return null;

  const choose = (next) => {
    setClinic(next);
    try {
      localStorage.setItem("clinic", JSON.stringify(next));
    } catch {
      // storage unavailable
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="bg-background hover:bg-muted focus-visible:ring-ring flex h-11 max-w-64 items-center gap-2.5 rounded-full py-1 pr-3 pl-1 text-left outline-none focus-visible:ring-2"
        >
          <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
            <Stethoscope className="size-4" />
          </span>
          <span className="hidden min-w-0 leading-tight sm:block">
            <span className="block truncate text-sm font-medium">{clinic?.name ?? "Choose clinic"}</span>
            <span className="text-muted-foreground block truncate text-xs capitalize">{clinic?.address}</span>
          </span>
          <ChevronsUpDown className="text-muted-foreground size-4 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className="min-w-64 rounded-xl">
        <DropdownMenuLabel className="text-muted-foreground text-xs">Clinics</DropdownMenuLabel>
        {clinics.map((c) => (
          <DropdownMenuItem key={c.id} onClick={() => choose(c)} className="gap-2.5 py-2">
            <span className="flex size-7 items-center justify-center rounded-lg border">
              <Stethoscope className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{c.name}</span>
              <span className="text-muted-foreground block truncate text-xs capitalize">{c.address}</span>
            </span>
            {clinic?.id === c.id && <Check className="text-primary size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
