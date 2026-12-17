"use client";
import { useContext, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, Clock3, FileText, Search } from "lucide-react";
import { MainContext } from "@/providers/auth-provider";
import { ClinicContext } from "@/providers/clinic-provider";
import { useDayBoard } from "@/hooks/use-schedule";
import { getClinicOverview } from "@/services/clinic-report-service";
import { getToday } from "@/services/follow-up-service";
import { cn } from "@/lib/utils";
import ScheduleCard from "./schedule-card";
import { ChairUsePanel, CollectionsPanel, KpiPanel, MoneyPanel, PanelSkeleton } from "./panels";
import { firstName, fromMin, greeting, initials, isoDate, periodRange, toMin, useNow } from "./lib";

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

export default function DashboardHome({ children }) {
  const { clinic } = useContext(ClinicContext);
  const { user } = useContext(MainContext);
  const now = useNow();
  const [period, setPeriod] = useState("today");
  const range = periodRange(period, now);
  const clinicId = clinic?.id;

  const { data: board, isLoading: boardLoading } = useDayBoard(clinicId);
  const { data: overview, isLoading: overviewLoading, isError: overviewError } = useQuery({
    queryKey: ["clinic-overview", clinicId, range.from, range.to],
    queryFn: () => getClinicOverview({ clinic_id: clinicId, ...range }),
    enabled: !!clinicId,
    select: (r) => r.data,
    keepPreviousData: true,
    retry: false,
  });
  const { data: today } = useQuery({
    queryKey: ["follow-ups", "today", clinicId],
    queryFn: () => getToday(clinicId),
    enabled: !!clinicId,
    select: (r) => r.data,
    retry: false,
  });

  const isToday = !board || board.date === isoDate(now);
  const live = (board?.bookings ?? []).filter((b) => b.stage !== "canceled");
  const doctors = [...new Set(live.map((b) => b.doctor_name).filter(Boolean))];
  const chairs = board?.chairs ?? [];
  const busy = live.filter((b) => b.stage === "in_chair");
  const interval = board?.interval_minutes || 30;
  const nextFree = busy.length && busy.length >= chairs.length ? Math.min(...busy.map((b) => toMin(b.slot) + interval)) : null;
  const name = firstName((user?.fullname || user?.username || "").replace(/^dr\.?\s+/i, ""));

  return (
    <div className="dash -mx-4 -my-4 min-h-full px-4 pt-6 pb-10 md:-mx-6 md:px-8">
      <div className="mx-auto max-w-[1500px]">
        <div className="flex flex-wrap items-center gap-2">
          <Chip icon={Building2} label="Clinic" value={clinic?.name ?? "—"} />
          <Chip
            icon={Clock3}
            label="Today"
            value={`${now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · ${now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`}
          />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Link
              href="/patients"
              className="flex items-center gap-2 rounded-full bg-[var(--d-panel)] py-2 pr-4 pl-3 text-sm text-[var(--d-muted)] shadow-sm backdrop-blur-md transition-colors hover:text-[var(--d-ink)]"
            >
              <Search className="size-4" aria-hidden /> Find a patient
            </Link>
            <Link
              href="/accounts/invoices"
              className="flex items-center gap-2 rounded-full bg-[var(--d-panel)] px-4 py-2 text-sm shadow-sm backdrop-blur-md transition-transform hover:-translate-y-0.5"
            >
              <FileText className="size-4" aria-hidden /> Invoices
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-4">
          <h1 className="text-[clamp(2.5rem,5.5vw,4.5rem)] leading-[0.95] font-normal tracking-[-0.035em] text-balance">
            {greeting(now.getHours())}
            {name ? (
              <>
                , <span className="font-extralight text-[var(--d-name)] capitalize">{name}</span>
              </>
            ) : null}
          </h1>
          <div className="ml-auto flex flex-col items-end gap-3">
            <div role="tablist" aria-label="Period for the figures below" className="flex rounded-full bg-[var(--d-panel)] p-1 shadow-sm backdrop-blur-md">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  role="tab"
                  aria-selected={period === p.key}
                  onClick={() => setPeriod(p.key)}
                  className={cn(
                    "rounded-full px-5 py-1.5 text-sm transition-colors",
                    period === p.key ? "bg-[var(--d-pill-on)] text-[var(--d-pill-on-fg)]" : "text-[var(--d-ink-2)] hover:text-[var(--d-ink)]",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {doctors.length ? (
                <span className="flex items-center gap-2 rounded-full bg-[var(--d-panel)] py-1 pr-3.5 pl-1 text-sm shadow-sm backdrop-blur-md">
                  <span className="flex -space-x-2">
                    {doctors.slice(0, 3).map((d) => (
                      <span key={d} title={d} className="grid size-7 place-items-center rounded-full border-2 border-[var(--d-chip)] bg-[var(--d-peri-soft)] text-[10px] font-medium text-[var(--d-peri-ink)]">
                        {initials(d)}
                      </span>
                    ))}
                  </span>
                  {doctors.length} {doctors.length === 1 ? "doctor" : "doctors"} seeing patients
                </span>
              ) : null}
              {chairs.length ? (
                <span className="flex items-center gap-2 rounded-full bg-[var(--d-panel)] px-3.5 py-1.5 text-sm shadow-sm backdrop-blur-md">
                  <span className={cn("size-2 rounded-full", busy.length ? "bg-[var(--d-orange)]" : "bg-[var(--d-line-strong)]")} aria-hidden />
                  {busy.length} of {chairs.length} chairs busy
                  {nextFree != null ? <span className="text-xs text-[var(--d-muted)]">· next free {fromMin(nextFree)}</span> : null}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <ScheduleCard board={board} today={today} isToday={isToday} now={now} isLoading={boardLoading} />
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-12">
          {overviewLoading && !overview ? (
            <>
              <PanelSkeleton className="xl:col-span-4" />
              <PanelSkeleton className="xl:col-span-5" />
              <PanelSkeleton className="xl:col-span-3 xl:row-span-2" />
              <PanelSkeleton className="md:col-span-2 xl:col-span-9" />
            </>
          ) : (
            <>
              {overviewError ? null : <CollectionsPanel overview={overview} period={period} className="xl:col-span-4" />}
              <ChairUsePanel board={board} isToday={isToday} now={now} className={overviewError ? "md:col-span-2 xl:col-span-12" : "xl:col-span-5"} />
              {overviewError ? null : (
                <>
                  <KpiPanel overview={overview} period={period} className="xl:col-span-3 xl:row-span-2" />
                  <MoneyPanel overview={overview} period={period} dues={today?.dues} className="md:col-span-2 xl:col-span-9" />
                </>
              )}
            </>
          )}
        </div>

        {children ? <div className="mt-4">{children}</div> : null}
      </div>
    </div>
  );
}

function Chip({ icon: Icon, label, value }) {
  return (
    <span className="flex items-center gap-2.5 rounded-full bg-[var(--d-panel)] py-1.5 pr-4 pl-1.5 shadow-sm backdrop-blur-md">
      <span className="grid size-8 place-items-center rounded-full bg-[var(--d-chip)]">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block text-[11px] text-[var(--d-muted)]">{label}</span>
        <span className="block text-sm">{value}</span>
      </span>
    </span>
  );
}
