"use client";
import AccountReports from "@/features/accounts/components/accounts-reports";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAccounts } from "@/services/treatment-service";
import { ClinicContext } from "@/providers/clinic-provider";
import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { getYear } from "date-fns";
import { parseAsString, useQueryState } from "nuqs";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { DatePickerWithRange } from "@/features/accounts/components/list/date-range-selector";

// Collections: what the clinic billed for treatments against what patients paid.
export default function Accounts() {
  const { clinic } = useContext(ClinicContext);
  const searchParams = useSearchParams();
  const searchParamStr = searchParams.toString();
  const currentYear = String(getYear(new Date()));
  const years = Array.from({ length: 10 }, (_, i) => String(getYear(new Date()) - i));

  const [year, setYear] = useQueryState("year", parseAsString.withDefault(currentYear));
  const [dateFrom, setDateFrom] = useQueryState("from", parseAsString.withDefault(""));
  const [dateTo, setDateTo] = useQueryState("to", parseAsString.withDefault(""));

  // The year always has a value, so only a non-default year or a date range counts as a filter.
  const isFiltered = year !== currentYear || !!dateFrom || !!dateTo;
  const resetFilter = () => {
    setYear(null);
    setDateFrom(null);
    setDateTo(null);
  };

  const { data, isLoading, isError, error } = useQuery({
    queryFn: () => fetchAccounts(clinic.id, searchParamStr),
    queryKey: [`accounts-${clinic.id}`, searchParamStr],
    enabled: !!clinic && !!clinic.id,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Collections</h1>
          <p className="text-muted-foreground text-sm">
            What was billed for treatments against what patients paid{clinic?.name ? ` at ${clinic.name}` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-32 rounded-full" aria-label="Year">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DatePickerWithRange className="w-auto" startDate={dateFrom} setStartDate={setDateFrom} endDate={dateTo} setEndDate={setDateTo} />
          {isFiltered && (
            <Button type="button" variant="ghost" className="rounded-full" onClick={resetFilter}>
              <RotateCcw /> Reset
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-3xl" />
            ))}
          </div>
          <Skeleton className="h-[380px] rounded-3xl" />
        </div>
      ) : isError ? (
        <p className="text-destructive rounded-2xl border p-6 text-sm">{error?.message ?? "Couldn't load collections."}</p>
      ) : data?.[0] ? (
        <AccountReports data={data} year={year} isRanged={!!dateFrom || !!dateTo} />
      ) : (
        <p className="text-muted-foreground rounded-2xl border border-dashed p-10 text-center text-sm">Nothing recorded for this period.</p>
      )}
    </div>
  );
}
