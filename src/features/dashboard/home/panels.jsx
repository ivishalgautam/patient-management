"use client";
import { useState } from "react";
import Link from "next/link";
import { Armchair, ArrowRight, ArrowUpRight, Gauge, TrendingUp, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { PERIOD_LABEL, fromMin, money, moneyShort, pct, ratio, shortName, toMin } from "./lib";

function PanelHead({ icon: Icon, title, sub, href, label }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--d-chip)] shadow-sm">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-medium">{title}</h2>
        {sub ? <p className="text-sm text-[var(--d-muted)]">{sub}</p> : null}
      </div>
      {href ? (
        <Link
          href={href}
          aria-label={label}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--d-chip)] shadow-sm transition-transform hover:-translate-y-0.5"
        >
          <ArrowUpRight className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

export function PanelSkeleton({ className }) {
  return <div className={cn("dash-panel min-h-64 animate-pulse", className)} />;
}

function Quiet({ children }) {
  return <p className="py-10 text-center text-sm text-[var(--d-muted)]">{children}</p>;
}

// --- Collections: the last 12 months, one stem per month ------------------------

const monthName = (m, style = "short") => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: style });

export function CollectionsPanel({ overview, period, className }) {
  const monthly = overview?.monthly ?? [];
  const [active, setActive] = useState(null);
  const last = monthly.length - 1;
  const shown = active ?? last;
  const max = Math.max(1, ...monthly.map((m) => m.collected));
  const thisMonth = monthly[last]?.collected ?? 0;
  const prevMonth = monthly[last - 1]?.collected ?? 0;
  const pace = prevMonth ? Math.round((100 * thisMonth) / prevMonth) : null;

  return (
    <section className={cn("dash-panel flex flex-col p-5", className)}>
      <PanelHead icon={TrendingUp} title="Collections" sub="Collected each month, last 12 months" href="/reports" label="Open reports" />
      <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
        <div>
          {pace != null ? (
            <span className="dash-num inline-block rounded-full bg-[var(--d-peri-soft)] px-2.5 py-0.5 text-xs text-[var(--d-peri-ink)]">
              {pace}% of last month so far
            </span>
          ) : null}
          <p className="dash-num mt-2 text-4xl font-light">{money(overview?.collected)}</p>
          <p className="text-sm text-[var(--d-muted)]">collected {PERIOD_LABEL[period].toLowerCase()}</p>
        </div>

        <div className="relative flex h-40 items-end gap-1 pt-6" onMouseLeave={() => setActive(null)} role="list" aria-label="Collected each month">
          {monthly.map((m, i) => {
            const on = i === shown;
            const h = Math.max(6, (m.collected / max) * 100);
            return (
              <button
                key={m.month}
                type="button"
                role="listitem"
                aria-label={`${monthName(m.month, "long")}: ${money(m.collected)} collected`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              >
                <span className="relative flex w-full flex-1 items-end justify-center">
                  <span className="absolute bottom-0 w-px bg-[var(--d-line-strong)]" style={{ height: `${h}%` }} />
                  <span
                    className={cn(
                      "absolute size-2.5 translate-y-1/2 rounded-full border-2 transition-transform",
                      on ? "scale-125 border-[var(--d-ink)] bg-[var(--d-ink)]" : "border-[var(--d-peri)] bg-[var(--d-chip)] group-hover:scale-125",
                    )}
                    style={{ bottom: `${h}%` }}
                  />
                  {on ? (
                    <span
                      className="dash-num absolute z-10 -translate-y-5 rounded-full bg-[var(--d-pill-on)] px-2 py-0.5 text-[11px] whitespace-nowrap text-[var(--d-pill-on-fg)]"
                      style={{ bottom: `${h}%` }}
                    >
                      {moneyShort(m.collected)}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "mt-2 grid size-6 place-items-center rounded-full text-[10px]",
                    on ? "bg-[var(--d-pill-on)] text-[var(--d-pill-on-fg)]" : "text-[var(--d-muted)]",
                  )}
                >
                  {monthName(m.month)[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// --- Chair use: each chair's day as a strip of slots ----------------------------

export function ChairUsePanel({ board, isToday, now, className }) {
  const chairs = board?.chairs ?? [];
  const slots = board?.slots ?? [];
  const interval = board?.interval_minutes || 30;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const live = (board?.bookings ?? []).filter((b) => b.stage !== "canceled");

  const rows = chairs.map((c) => {
    const mine = live.filter((b) => b.chair_id === c.id);
    const taken = new Map(mine.map((b) => [b.slot, b]));
    const ticks = slots.map((s) => {
      const b = taken.get(s);
      if (!b) return "free";
      return !isToday || toMin(s) <= nowMin || b.stage === "done" ? "used" : "ahead";
    });
    const used = ticks.filter((t) => t !== "free").length;
    const current = mine.find((b) => b.stage === "in_chair");
    const nextFree = isToday ? slots.find((s) => toMin(s) >= nowMin && !taken.has(s)) : null;
    return { ...c, ticks, share: slots.length ? used / slots.length : 0, current, nextFree };
  });
  const avg = rows.length ? rows.reduce((s, r) => s + r.share, 0) / rows.length : null;

  return (
    <section className={cn("dash-panel flex flex-col p-5", className)}>
      <PanelHead icon={Armchair} title="Chair use" sub={`${isToday ? "Today" : board?.date ?? ""} · ${chairs.length} chairs · booked slots`} href="/appointments/board" label="Open the chair board" />
      {!rows.length ? (
        <Quiet>Add chairs on the chair board to track how full each one is.</Quiet>
      ) : (
        <div className="mt-4 flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div>
            <p className="dash-num text-5xl font-light">{pct(avg)}</p>
            <p className="text-sm text-[var(--d-muted)]">average booked</p>
            </div>
            <ul className="space-y-1 text-xs text-[var(--d-muted)]">
              <li className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-[var(--d-ink)]" />Seen or in progress</li>
              <li className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-[var(--d-orange)]" />Booked later</li>
              <li className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-[var(--d-line-strong)]" />Free</li>
            </ul>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(84px,1fr))] gap-4">
            {rows.map((r) => (
              <div key={r.id} className="min-w-0 border-l border-[var(--d-line-strong)] pl-3">
                <p className="truncate text-xs text-[var(--d-muted)]">{r.name}</p>
                <p className="dash-num text-2xl font-light">{pct(r.share)}</p>
                <p className="truncate text-xs text-[var(--d-muted)]">
                  {r.current ? <span className="capitalize">{shortName(r.current.patient_name)}</span> : r.nextFree ? `free from ${fromMin(toMin(r.nextFree))}` : isToday ? "booked out" : `${interval} min slots`}
                </p>
                <div className="mt-3 flex h-20 items-end gap-px overflow-hidden" aria-label={`${r.name}: ${pct(r.share)} of slots booked`} role="img">
                  {r.ticks.map((t, i) => (
                    <span
                      key={i}
                      className={cn(
                        "max-w-[3px] min-w-0 flex-1 rounded-full",
                        t === "used" && "h-full bg-[var(--d-ink)]",
                        t === "ahead" && "h-full bg-[var(--d-orange)]",
                        t === "free" && "h-1/2 bg-[var(--d-line-strong)]",
                      )}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// --- Clinical KPIs: five rates on one radar --------------------------------------

const TARGET = 0.8;

export function KpiPanel({ overview, period, className }) {
  const o = overview;
  const kpis = o
    ? [
        { label: "Plan acceptance", value: ratio(o.plans.approved, o.plans.planned) },
        { label: "Plans started", value: ratio(o.plans.started, o.plans.planned) },
        { label: "Visits completed", value: ratio(o.appointments.completed, o.appointments.total - o.appointments.cancelled) },
        { label: "Kept bookings", value: o.appointments.total ? 1 - o.appointments.cancelled / o.appointments.total : null },
        { label: "Collection rate", value: ratio(o.collected, o.billed) },
      ]
    : [];
  const below = kpis.filter((k) => k.value != null && k.value < TARGET).length;
  const measured = kpis.filter((k) => k.value != null).length;

  const size = 260;
  const c = size / 2;
  const R = 80;
  const point = (i, r) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / kpis.length;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  };
  const poly = (fn) => kpis.map((k, i) => point(i, fn(k)).join(",")).join(" ");

  return (
    <section className={cn("dash-panel flex flex-col p-5", className)}>
      <PanelHead icon={Gauge} title="Clinical KPIs" sub={`${PERIOD_LABEL[period]} vs ${Math.round(TARGET * 100)}% mark`} href="/reports" label="Open reports" />
      {!kpis.length ? (
        <Quiet>No figures yet.</Quiet>
      ) : (
        <>
          <div className="my-auto flex justify-center pt-3">
          <svg viewBox={`-54 4 ${size + 108} ${size - 8}`} className="block h-auto w-full overflow-visible" role="img" aria-label="Clinical KPIs radar">
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <polygon key={f} points={poly(() => R * f)} fill="none" stroke="var(--d-line)" strokeWidth="1" />
            ))}
            {kpis.map((_, i) => {
              const [x, y] = point(i, R);
              return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--d-line)" strokeWidth="1" />;
            })}
            <polygon points={poly(() => R * TARGET)} fill="none" stroke="var(--d-ink)" strokeOpacity="0.5" strokeWidth="1.25" strokeDasharray="4 4" />
            <g className="dash-settle">
              <polygon points={poly((k) => R * (k.value ?? 0))} fill="var(--d-peri)" fillOpacity="0.32" stroke="var(--d-peri)" strokeWidth="2" strokeLinejoin="round" />
              {kpis.map((k, i) => {
                const [x, y] = point(i, R * (k.value ?? 0));
                return <circle key={k.label} cx={x} cy={y} r="3.5" fill="var(--d-ink)" stroke="var(--d-chip)" strokeWidth="2" />;
              })}
            </g>
            {kpis.map((k, i) => {
              const [x, y] = point(i, R + 26);
              const anchor = Math.abs(x - c) < 8 ? "middle" : x > c ? "start" : "end";
              const low = k.value != null && k.value < TARGET;
              return (
                <text key={k.label} x={x} y={y} textAnchor={anchor} className="fill-[var(--d-muted)] text-[11px]">
                  <tspan x={x} dy="-0.2em">{k.label}</tspan>
                  <tspan x={x} dy="1.25em" className={cn("text-[13px] font-semibold", low ? "fill-[var(--d-orange)]" : "fill-[var(--d-ink)]")}>
                    {pct(k.value)}
                  </tspan>
                </text>
              );
            })}
          </svg>
          </div>
          <p className="mt-auto pt-3 text-center text-xs text-[var(--d-muted)]">
            {measured ? `${below} of ${measured} below the mark · dashed line = ${Math.round(TARGET * 100)}%` : "Not enough activity in this period yet."}
          </p>
        </>
      )}
    </section>
  );
}

// --- Money: billed, collected and what's still owed --------------------------------

export function MoneyPanel({ overview, period, dues = [], className }) {
  const o = overview ?? {};
  const billed = o.billed ?? 0;
  const collected = o.collected ?? 0;
  const share = billed ? Math.min(1, collected / billed) : collected ? 1 : 0;
  const owedToday = dues.reduce((s, d) => s + (Number(d.due) || 0), 0);

  return (
    <section className={cn("dash-panel flex flex-col p-5", className)}>
      <PanelHead icon={Wallet} title="Money" sub={`${PERIOD_LABEL[period]} · billed ${money(billed)}`} href="/accounts" label="Open accounts" />
      <div className="mt-5 flex flex-wrap items-end gap-x-10 gap-y-4">
        <p className="dash-num text-5xl font-extralight text-[var(--d-ink-2)] sm:text-6xl">
          {money(collected)} <span className="text-sm font-normal tracking-normal text-[var(--d-muted)]">collected</span>
        </p>
        <dl className="grid w-full grid-cols-2 sm:ml-auto sm:w-auto gap-x-8 gap-y-3 sm:grid-cols-4">
          <Fact label="per treatment" value={o.treatments ? money(Math.round(billed / o.treatments)) : "–"} />
          <Fact label={`owed by ${o.outstanding_patients ?? 0} patients`} value={money(o.outstanding)} />
          <Fact label="collection rate" value={pct(ratio(collected, billed))} />
          <Fact label="discounts" value={money(o.discounts)} />
        </dl>
      </div>

      <div className="mt-5 flex h-11 gap-1.5" role="img" aria-label={`${money(collected)} collected of ${money(billed)} billed`}>
        <div className="flex items-center rounded-full bg-[var(--d-peri-soft)] px-4 text-sm text-[var(--d-peri-ink)]" style={{ flexGrow: Math.max(share, 0.08) }}>
          <span className="dash-num truncate">Collected {money(collected)}</span>
        </div>
        {billed > collected ? (
          <div className="flex items-center rounded-full bg-[var(--d-yellow)] px-4 text-sm text-[var(--d-yellow-ink)]" style={{ flexGrow: Math.max(1 - share, 0.08) }}>
            <span className="dash-num truncate">Not yet paid {money(billed - collected)}</span>
          </div>
        ) : null}
      </div>

      {dues.length ? (
        <Link
          href="/today"
          className="mt-4 inline-flex items-center gap-2 self-start rounded-full bg-[var(--d-peri-soft)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--d-peri-ink)] transition-transform hover:-translate-y-0.5"
        >
          {dues.length} {dues.length === 1 ? "patient" : "patients"} on today&apos;s list owe {money(owedToday)}
          <span className="grid size-7 place-items-center rounded-full bg-[var(--d-pill-on)] text-[var(--d-pill-on-fg)]">
            <ArrowRight className="size-3.5" />
          </span>
        </Link>
      ) : null}
    </section>
  );
}

function Fact({ label, value }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-[var(--d-muted)]">{label}</dt>
      <dd className="dash-num text-xl font-light">{value}</dd>
    </div>
  );
}
