"use client";
import { DataTableSearch } from "@/components/ui/table/data-table-search";
import { useUserTableFilters } from "@/features/dashboard/components/list/use-user-table-filters";
import { DataTableResetFilter } from "@/components/ui/table/data-table-reset-filter";
import Link from "next/link";
import { Calendar, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function UserTableActions() {
  const {
    resetFilters,
    searchQuery,
    setPage,
    setSearchQuery,
    isAnyFilterActive,
  } = useUserTableFilters();

  return (
    <div className="my-3 flex flex-wrap items-center gap-4">
      <DataTableSearch
        searchKey="name"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        setPage={setPage}
      />
      <Link
        href={"/users/create/patient"}
        className={buttonVariants({ variant: "" })}
      >
        <UserPlus size={20} /> Add Patient
      </Link>
      <Link
        href={"/appointments/create"}
        className={cn(
          buttonVariants({ variant: "secondary" }),
          "bg-primary/10 text-primary hover:bg-primary/15",
        )}
      >
        <Calendar size={20} /> Add Appointment
      </Link>
      <DataTableResetFilter
        isFilterActive={isAnyFilterActive}
        onReset={resetFilters}
      />
    </div>
  );
}
