"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { useWaitingReport } from "@/hooks/use-schedule";
import RangeFilter from "@/features/accounts/components/range-filter";
import { formatDay, rangePreset } from "@/features/accounts/lib";
import { cn } from "@/lib/utils";

const mins = (m) => (m == null ? "—" : `${m} min`);
const hourLabel = (h) => `${((h + 11) % 12) + 1} ${h < 12 ? "am" : "pm"}`;

// Patient waiting-time analysis from the chair board's check-in / seated times.
export default function WaitingReport() {
  const { clinic } = useCurrentClinic();
  const [range, setRange] = useState(() => rangePreset("this_month"));
  const ready = !!clinic && range.from && range.to;
  const { data: r, isLoading } = useWaitingReport({ clinic_id: clinic?.id, ...range }, { enabled: !!ready });
  const t = r?.totals;
  const cards = [
    { label: "Appointments", value: t?.appointments ?? "—" },
    { label: "Arrived", value: t?.arrived ?? "—" },
    { label: "No-shows", value: t?.no_shows ?? "—", tone: t?.no_shows ? "text-amber-600" : "" },
    { label: "Average wait", value: mins(t?.avg_wait), tone: t?.avg_wait >= 15 ? "text-red-600" : "", strong: true },
    { label: "Longest wait", value: mins(t?.longest_wait) },
    { label: "Average chair time", value: mins(t?.avg_chair) },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Waiting times</h2>
        <p className="text-muted-foreground text-sm">How long patients wait between checking in and sitting in the chair{clinic ? ` at ${clinic.name}` : ""}.</p>
      </div>
      <RangeFilter range={range} onChange={setRange} />
      {!range.from || !range.to ? <p className="text-muted-foreground text-sm">Choose a start and end date.</p> : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className={cn("bg-card rounded-2xl border p-4 shadow-xs", c.strong && "border-primary/40 bg-primary/5")}>
            <p className="text-muted-foreground text-xs">{c.label}</p>
            <p className={cn("mt-1 text-2xl font-semibold tabular-nums", c.tone)}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bg-card rounded-2xl border p-5 shadow-xs">
          <h3 className="mb-1 font-semibold">Busy hours</h3>
          <p className="text-muted-foreground mb-3 text-xs">Average wait by the hour patients arrived.</p>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : !r?.by_hour.length ? (
            <p className="text-muted-foreground py-10 text-center text-sm">No check-ins recorded yet. Use the chair board to check patients in.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r.by_hour.map((h) => ({ ...h, label: hourLabel(h.hour) }))}>
                  <CartesianGrid vertical={false} strokeOpacity={0.15} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={32} />
                  <Tooltip
                    formatter={(v, name) => [name === "avg_wait" ? `${v} min` : v, name === "avg_wait" ? "Average wait" : "Arrivals"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }}
                  />
                  <Bar dataKey="avg_wait" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="bg-card overflow-hidden rounded-2xl border shadow-xs">
          <h3 className="px-5 pt-5 font-semibold">By doctor</h3>
          <table className="mt-3 w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs">
              <tr className="[&>th]:px-5 [&>th]:py-2 [&>th]:text-left [&>th]:font-medium">
                <th>Doctor</th>
                <th className="!text-right">Appointments</th>
                <th className="!text-right">Avg wait</th>
                <th className="!text-right">Avg chair time</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(r?.by_doctor ?? []).map((d) => (
                <tr key={d.doctor} className="[&>td]:px-5 [&>td]:py-2">
                  <td className="capitalize">{d.doctor}</td>
                  <td className="text-right tabular-nums">{d.appointments}</td>
                  <td className="text-right tabular-nums">{mins(d.avg_wait)}</td>
                  <td className="text-right tabular-nums">{mins(d.avg_chair)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Day</th>
              <th className="!text-right">Appointments</th>
              <th className="!text-right">Arrived</th>
              <th className="!text-right">Avg wait</th>
              <th className="!text-right">Avg chair time</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(r?.by_day ?? []).map((d) => (
              <tr key={d.date} className="[&>td]:px-4 [&>td]:py-2">
                <td>{formatDay(d.date)}</td>
                <td className="text-right tabular-nums">{d.appointments}</td>
                <td className="text-right tabular-nums">{d.arrived}</td>
                <td className={cn("text-right tabular-nums", d.avg_wait >= 15 && "text-red-600")}>{mins(d.avg_wait)}</td>
                <td className="text-right tabular-nums">{mins(d.avg_chair)}</td>
              </tr>
            ))}
            {!r?.by_day.length && (
              <tr>
                <td colSpan={5} className="text-muted-foreground p-8 text-center">
                  No appointments in this period
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
