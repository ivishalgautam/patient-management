"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Loader2 } from "lucide-react";
import { useCheckIn, useSeat } from "@/hooks/use-schedule";
import { cn } from "@/lib/utils";
import { clock, duration, fromMin, minutesSince, shortName, toMin } from "./lib";

const PX_PER_MIN = 2.2;
const ROW_H = 58;
const LANE_H = 50;
// Short slots still get a readable chip; lanes are packed on this width.
const MIN_CHIP_MIN = 48;

const FILTERS = [
  { key: "all", label: "All", match: () => true },
  { key: "booked", label: "Expected", match: (b) => b.stage === "booked" },
  { key: "waiting", label: "Waiting", match: (b) => b.stage === "waiting" },
  { key: "in_chair", label: "In chair", match: (b) => b.stage === "in_chair" },
  { key: "done", label: "Finished", match: (b) => b.stage === "done" },
];

// Puts overlapping bookings of one row on separate lanes.
function packLanes(items) {
  const ends = [];
  return items
    .slice()
    .sort((a, b) => a.start - b.start)
    .map((it) => {
      let lane = ends.findIndex((end) => end <= it.start);
      if (lane === -1) lane = ends.length;
      ends[lane] = it.end;
      return { ...it, lane };
    });
}

export default function ScheduleCard({ board, today, isToday, now, isLoading }) {
  const [filter, setFilter] = useState("all");
  const bookings = board?.bookings ?? [];
  const live = bookings.filter((b) => b.stage !== "canceled");
  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, live.filter(f.match).length]));

  const tabs = [
    { label: "Follow-ups", count: today?.follow_ups?.length },
    { label: "Plan approvals", count: today?.approvals?.length },
    { label: "Dues", count: today?.dues?.length },
    { label: "Birthdays", count: today?.birthdays?.length },
  ].filter((t) => t.count);

  return (
    <section className="dash-panel p-3 sm:p-4" aria-labelledby="dash-schedule">
      <div className="flex flex-wrap items-center gap-2 px-2 pt-1 pb-3">
        <h2 id="dash-schedule" className="flex items-center gap-2 text-lg font-medium">
          Today&apos;s schedule
          <span className="dash-num grid min-w-6 place-items-center rounded-full bg-[var(--d-pill-on)] px-1.5 text-xs text-[var(--d-pill-on-fg)]">
            {live.length}
          </span>
        </h2>
        {tabs.length ? (
          <nav aria-label="Today's lists" className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <Link
                key={t.label}
                href="/today"
                className="rounded-full border border-[var(--d-line)] bg-[var(--d-chip)]/60 px-3 py-1 text-sm text-[var(--d-ink-2)] transition-colors hover:bg-[var(--d-chip)]"
              >
                {t.label} <span className="dash-num text-[var(--d-muted)]">{t.count}</span>
              </Link>
            ))}
          </nav>
        ) : null}
        <div className="ml-auto flex max-w-full min-w-0 items-center gap-2">
          <div role="tablist" aria-label="Show appointments" className="dash-scroll flex max-w-full overflow-x-auto rounded-full bg-[var(--d-line)] p-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm whitespace-nowrap transition-colors",
                  filter === f.key ? "bg-[var(--d-pill-on)] text-[var(--d-pill-on-fg)]" : "text-[var(--d-ink-2)] hover:text-[var(--d-ink)]",
                )}
              >
                {f.label} <span className="dash-num opacity-60">{counts[f.key]}</span>
              </button>
            ))}
          </div>
          <Link
            href="/appointments/board"
            aria-label="Open the chair board"
            className="grid size-9 place-items-center rounded-full bg-[var(--d-chip)] text-[var(--d-ink)] shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(240px,300px)_1fr]">
        <NextUp bookings={bookings} isToday={isToday} now={now} />
        <div className="min-w-0 rounded-[22px] bg-[var(--d-panel-solid)]/70 p-3">
          {isLoading && !board ? (
            <div className="h-64 animate-pulse rounded-2xl bg-[var(--d-line)]" />
          ) : !board?.chairs?.length && !live.length ? (
            <EmptyTimeline />
          ) : (
            <Timeline board={board} isToday={isToday} now={now} match={FILTERS.find((f) => f.key === filter).match} />
          )}
        </div>
      </div>
    </section>
  );
}

function EmptyTimeline() {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
      <CalendarDays className="size-6 text-[var(--d-muted)]" aria-hidden />
      <p className="max-w-xs text-sm text-[var(--d-muted)]">
        No appointments today. Set up chairs on the chair board to see each chair&apos;s day here.
      </p>
      <Link href="/appointments/create" className="rounded-full bg-[var(--d-pill-on)] px-4 py-1.5 text-sm text-[var(--d-pill-on-fg)]">
        Book appointment
      </Link>
    </div>
  );
}

// The patient who needs the front desk next: the longest wait, else the next arrival.
function pickNext(bookings, nowMin) {
  const waiting = bookings
    .filter((b) => b.stage === "waiting")
    .sort((a, b) => new Date(a.checked_in_at) - new Date(b.checked_in_at));
  if (waiting.length) return waiting[0];
  const upcoming = bookings.filter((b) => b.stage === "booked").sort((a, b) => toMin(a.slot) - toMin(b.slot));
  return upcoming.find((b) => toMin(b.slot) >= nowMin - 30) ?? upcoming[0] ?? null;
}

function NextUp({ bookings, isToday, now }) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const next = pickNext(bookings, nowMin);
  const seat = useSeat();
  const checkIn = useCheckIn();
  const inChair = bookings.filter((b) => b.stage === "in_chair").length;

  if (!next) {
    const done = bookings.filter((b) => b.stage === "done").length;
    return (
      <div className="flex min-h-56 flex-col justify-between rounded-[22px] bg-gradient-to-b from-[#5367c9] via-[#8a8fd6] to-[#e9b3c2] p-5 text-white">
        <p className="text-sm text-white/85">Next up</p>
        <div>
          <p className="text-2xl font-light">Nobody waiting</p>
          <p className="mt-1 text-sm text-white/85">
            {inChair ? `${inChair} in the chair · ` : ""}
            {done} finished today
          </p>
        </div>
      </div>
    );
  }

  const waiting = next.stage === "waiting";
  const waited = minutesSince(next.checked_in_at, now);
  const busy = seat.isLoading || checkIn.isLoading;

  return (
    <div className="relative flex min-h-56 flex-col overflow-hidden rounded-[22px] bg-gradient-to-b from-[#4d61c4] via-[#8589d2] to-[#ebb6c4] p-5 text-white">
      <p className="dash-num text-xs tracking-wide text-white/85 uppercase">
        Next up · {clock(next.slot)}
      </p>
      <Link href={`/patients/${next.patient_id}`} className="mt-3 text-2xl leading-tight font-light capitalize underline-offset-4 hover:underline">
        {next.patient_name}
      </Link>
      <p className="mt-1 text-sm text-white/85">
        {[next.doctor_name, next.chair_name, waiting ? "in the waiting room" : "not arrived yet"].filter(Boolean).join(" · ")}
      </p>
      {waiting && waited != null ? <p className="mt-3 text-sm text-white">Waiting {duration(waited)}</p> : null}

      <div className="mt-auto flex items-center gap-2 pt-5">
        {waiting && next.chair_id ? (
          <ActionPill busy={busy} onClick={() => seat.mutate({ id: next.id })}>
            Seat in {next.chair_name}
          </ActionPill>
        ) : waiting ? (
          <Link href="/appointments/board" className="inline-flex items-center gap-1.5 rounded-full bg-[#14171d] px-4 py-2 text-sm text-white">
            Pick a chair <ArrowRight className="size-3.5" />
          </Link>
        ) : isToday ? (
          <ActionPill busy={busy} onClick={() => checkIn.mutate(next.id)}>
            Check in
          </ActionPill>
        ) : null}
        {next.patient_phone ? (
          <a href={`tel:${next.patient_phone}`} className="rounded-full bg-white/90 px-4 py-2 text-sm text-[#14171d] transition-colors hover:bg-white">
            Call
          </a>
        ) : null}
      </div>
    </div>
  );
}

function ActionPill({ busy, onClick, children }) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full bg-[#14171d] px-4 py-2 text-sm text-white transition-transform hover:-translate-y-0.5 disabled:opacity-70"
    >
      {children}
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ArrowRight className="size-3.5" />}
    </button>
  );
}

function Timeline({ board, isToday, now, match }) {
  const scroller = useRef(null);
  const interval = board.interval_minutes || 30;
  const live = board.bookings;

  const { start, end, rows } = useMemo(() => {
    const times = [...board.slots.map(toMin), ...live.map((b) => toMin(b.slot))];
    const lo = times.length ? Math.min(...times) : 9 * 60;
    const hi = times.length ? Math.max(...times) + Math.max(interval, MIN_CHIP_MIN) : 18 * 60;
    const byChair = new Map(board.chairs.map((c) => [c.id, []]));
    const loose = [];
    for (const b of live) (byChair.get(b.chair_id) ?? loose).push(b);
    const span = Math.max(interval, MIN_CHIP_MIN);
    const toItems = (list) => packLanes(list.map((b) => ({ b, start: toMin(b.slot), end: toMin(b.slot) + span })));
    const doctorOf = (list) => {
      const tally = {};
      for (const b of list) if (b.doctor_name) tally[b.doctor_name] = (tally[b.doctor_name] ?? 0) + 1;
      return Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    };
    const out = board.chairs.map((c) => ({ id: c.id, name: c.name, color: c.color, doctor: doctorOf(byChair.get(c.id)), items: toItems(byChair.get(c.id)) }));
    if (loose.length) out.push({ id: "none", name: "No chair", color: null, doctor: `${loose.length} to place`, items: toItems(loose) });
    return { start: Math.floor(lo / 60) * 60, end: Math.ceil(hi / 60) * 60, rows: out };
  }, [board, live, interval]);

  const width = (end - start) * PX_PER_MIN;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const showNow = isToday && nowMin >= start && nowMin <= end;
  const hours = [];
  for (let m = start; m <= end; m += 60) hours.push(m);

  useEffect(() => {
    if (!scroller.current || !showNow) return;
    scroller.current.scrollLeft = Math.max(0, (nowMin - start - 90) * PX_PER_MIN);
    // Only on first layout; later ticks shouldn't yank the scroll position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.date]);

  return (
    <div className="flex">
      <div className="w-24 shrink-0 pt-8">
        {rows.map((r) => (
          <div key={r.id} style={{ height: Math.max(ROW_H, (Math.max(0, ...r.items.map((i) => i.lane)) + 1) * LANE_H + 8) }} className="flex flex-col justify-center pr-2">
            <span className="flex items-center gap-1.5 text-sm font-medium">
              {r.color ? <span className="size-2 rounded-full" style={{ background: r.color }} aria-hidden /> : null}
              <span className="truncate">{r.name}</span>
            </span>
            {r.doctor ? <span className="truncate text-xs text-[var(--d-muted)]">{r.doctor.replace(/^dr\.?\s+/i, "Dr. ")}</span> : null}
          </div>
        ))}
      </div>

      <div ref={scroller} className="dash-scroll min-w-0 flex-1 overflow-x-auto pb-2">
        <div className="relative" style={{ width }}>
          <div className="relative h-8">
            {hours.filter((m) => !showNow || Math.abs(m - nowMin) > 22).map((m) => (
              <span key={m} className="dash-num absolute top-1 -translate-x-1/2 text-xs text-[var(--d-muted)]" style={{ left: (m - start) * PX_PER_MIN }}>
                {fromMin(m)}
              </span>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-8 bottom-0">
            {hours.map((m) => (
              <span key={m} className="absolute top-0 bottom-0 w-px bg-[var(--d-line)]" style={{ left: (m - start) * PX_PER_MIN }} />
            ))}
          </div>

          {rows.map((r) => {
            const lanes = Math.max(0, ...r.items.map((i) => i.lane)) + 1;
            const h = Math.max(ROW_H, lanes * LANE_H + 8);
            return (
              <div key={r.id} className="relative border-t border-[var(--d-line)]" style={{ height: h }}>
                {r.items.map(({ b, start: s, lane }) => (
                  <Chip
                    key={b.id}
                    b={b}
                    now={now}
                    late={isToday && b.stage === "booked" && nowMin > s + 15}
                    dim={!match(b)}
                    style={{
                      left: (s - start) * PX_PER_MIN + 2,
                      width: Math.max(interval, MIN_CHIP_MIN) * PX_PER_MIN - 4,
                      top: 4 + lane * LANE_H + (lanes === 1 ? (h - LANE_H - 8) / 2 : 0),
                    }}
                  />
                ))}
              </div>
            );
          })}

          {showNow ? (
            <div className="pointer-events-none absolute top-0 bottom-0" style={{ left: (nowMin - start) * PX_PER_MIN }}>
              <span className="dash-num absolute top-0.5 -translate-x-1/2 rounded-full bg-[var(--d-orange)] px-1.5 py-0.5 text-[11px] text-white">
                {fromMin(nowMin)}
              </span>
              <span className="absolute top-7 bottom-0 w-px border-l border-dashed border-[var(--d-orange)]" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Chip({ b, now, late, dim, style }) {
  const waited = minutesSince(b.checked_in_at, b.seated_at ? new Date(b.seated_at) : now);
  const meta =
    b.stage === "in_chair"
      ? `In chair ${duration(minutesSince(b.seated_at, now))}`
      : b.stage === "waiting"
        ? `Waiting ${duration(waited)}`
        : b.stage === "done"
          ? "Finished"
          : b.stage === "canceled"
            ? "Cancelled"
            : late
              ? "Not arrived"
              : b.doctor_name ?? "";

  return (
    <Link
      href={`/patients/${b.patient_id}`}
      title={`${b.patient_name} · ${clock(b.slot)} · ${meta}`}
      style={{ ...style, height: 44 }}
      className={cn(
        "absolute flex min-w-0 flex-col justify-center overflow-hidden rounded-xl px-2.5 leading-tight transition-[opacity,transform] hover:z-10 hover:-translate-y-0.5",
        b.stage === "in_chair" && "bg-[var(--d-pill-on)] text-[var(--d-pill-on-fg)] shadow-md",
        b.stage === "waiting" && "bg-[var(--d-peri-soft)] text-[var(--d-peri-ink)]",
        b.stage === "booked" && !late && "border border-[var(--d-line)] bg-[var(--d-chip)] shadow-sm",
        late && "border border-[var(--d-orange)] bg-[var(--d-orange-soft)]",
        b.stage === "done" && "border border-[var(--d-line)] text-[var(--d-muted)]",
        b.stage === "canceled" && "dash-hatch text-[var(--d-muted)] line-through",
        dim && "opacity-25",
      )}
    >
      <span className="truncate text-[13px] font-medium capitalize">{shortName(b.patient_name)}</span>
      <span className={cn("truncate text-[11px]", b.stage === "in_chair" ? "opacity-75" : "opacity-80")}>{meta}</span>
    </Link>
  );
}

