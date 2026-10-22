"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Armchair,
  ChevronLeft,
  ChevronRight,
  Clock,
  DoorOpen,
  Loader2,
  MoreVertical,
  Settings2,
  Stethoscope,
  Undo2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SimpleSelect } from "@/features/leads/components/shared";
import EntityAvatar from "@/features/leads/components/design-system/entity-avatar";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import {
  useAssignChair,
  useCheckIn,
  useChairs,
  useCompleteAppointment,
  useCreateChair,
  useDayBoard,
  useFinishVisit,
  useSeat,
  useUndoStep,
  useUpdateChair,
} from "@/hooks/use-schedule";
import { fetchFormattedServices } from "@/services/service-service";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";

const STAGE = {
  booked: { label: "Not arrived", className: "bg-muted text-muted-foreground" },
  waiting: {
    label: "Waiting",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  in_chair: {
    label: "In chair",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  done: {
    label: "Done",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  canceled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground line-through",
  },
};
const DOCTOR_COLORS = [
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
  "#ef4444",
  "#6366f1",
];
const doctorColor = (name = "") =>
  DOCTOR_COLORS[
    [...name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % DOCTOR_COLORS.length
  ];

const iso = (d) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const shift = (date, days) =>
  iso(new Date(new Date(`${date}T00:00:00`).getTime() + days * 86_400_000));
const longDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
const mins = (m) =>
  m == null
    ? ""
    : m < 60
      ? `${m} min`
      : `${Math.floor(m / 60)} h ${m % 60} min`;

// Live minutes since a timestamp, refreshed every 30 s.
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const since = (ts, now) =>
  ts ? Math.max(0, Math.round((now - new Date(ts).getTime()) / 60000)) : null;

// Front-desk chair board (Dentee's cabin / chair management): the waiting
// room on the left, one column per chair, the patient's journey on each card.
export default function ChairBoard() {
  const { clinic } = useCurrentClinic();
  const { can } = useMyAccess();
  const [date, setDate] = useState(() => iso(new Date()));
  const [chairsOpen, setChairsOpen] = useState(false);
  const [completing, setCompleting] = useState(null);
  const { data: board, isLoading } = useDayBoard(clinic?.id, date);
  const now = useNow();
  const isToday = date === iso(new Date());
  const canManage = can("appointments.manage");

  const { unassigned, byChair } = useMemo(() => {
    const live = (board?.bookings ?? []).filter((b) => b.stage !== "canceled");
    const map = Object.fromEntries(
      (board?.chairs ?? []).map((c) => [c.id, []]),
    );
    const rest = [];
    for (const b of live)
      (b.chair_id && map[b.chair_id] ? map[b.chair_id] : rest).push(b);
    return { unassigned: rest, byChair: map };
  }, [board]);

  const s = board?.stats;
  const stats = [
    { label: "Appointments", value: s?.booked },
    { label: "Not arrived", value: s?.no_show },
    {
      label: "Waiting",
      value: s?.waiting,
      tone: s?.waiting ? "text-amber-600" : "",
    },
    {
      label: "In chair",
      value: s?.in_chair,
      tone: s?.in_chair ? "text-sky-600" : "",
    },
    { label: "Done", value: s?.done, tone: "text-emerald-600" },
    {
      label: "Average wait",
      value: s?.avg_wait_minutes == null ? "—" : mins(s.avg_wait_minutes),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Chair board</h2>
          <p className="text-muted-foreground text-sm">
            {clinic
              ? `${clinic.name} · ${longDate(date)}`
              : "Pick a clinic in the header"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setDate(shift(date, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <DatePicker
              className="h-9 w-44"
              value={date}
              onChange={(d) => d && setDate(d)}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => setDate(shift(date, 1))}
              aria-label="Next day"
            >
              <ChevronRight className="size-4" />
            </Button>
            {!isToday && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDate(iso(new Date()))}
              >
                Today
              </Button>
            )}
          </div>
          {can("clinics.manage") && (
            <Button
              variant="outline"
              onClick={() => setChairsOpen(true)}
              disabled={!clinic}
            >
              <Settings2 className="size-4" /> Chairs
            </Button>
          )}
          <Button asChild>
            <Link href="/appointments/create">Book appointment</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {stats.map((st) => (
          <div
            key={st.label}
            className="bg-card rounded-xl border px-3 py-2 shadow-xs"
          >
            <p className="text-muted-foreground text-[11px]">{st.label}</p>
            <p className={cn("text-lg font-semibold tabular-nums", st.tone)}>
              {st.value ?? "—"}
            </p>
          </div>
        ))}
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading the day…</p>
      ) : board && !board.chairs.length ? (
        <div className="bg-card rounded-2xl border p-10 text-center">
          <Armchair className="text-muted-foreground mx-auto mb-2 size-8" />
          <p className="font-medium">
            Add your chairs to start using the board
          </p>
          <p className="text-muted-foreground text-sm">
            One per dental chair or cabin, e.g. &quot;Chair 1&quot;, &quot;Cabin
            A&quot;.
          </p>
          {can("clinics.manage") && (
            <Button className="mt-3" onClick={() => setChairsOpen(true)}>
              Add chairs
            </Button>
          )}
        </div>
      ) : (
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
          <Lane
            title="Waiting room"
            subtitle={`${unassigned.length} without a chair`}
            icon={DoorOpen}
            color="#94a3b8"
            className="w-80"
          >
            {unassigned.map((b) => (
              <BookingCard
                key={b.id}
                b={b}
                now={now}
                chairs={board.chairs}
                canManage={canManage}
                isToday={isToday}
                onComplete={setCompleting}
              />
            ))}
            {!unassigned.length && <Empty>Everyone has a chair</Empty>}
          </Lane>
          {board?.chairs.map((chair) => {
            const list = byChair[chair.id] ?? [];
            const current = list.find((b) => b.stage === "in_chair");
            return (
              <Lane
                key={chair.id}
                title={chair.name}
                subtitle={current ? `In use · ${current.patient_name}` : "Free"}
                icon={Armchair}
                color={chair.color}
                busy={!!current}
                className="w-76"
              >
                {list.map((b) => (
                  <BookingCard
                    key={b.id}
                    b={b}
                    now={now}
                    chairs={board.chairs}
                    canManage={canManage}
                    isToday={isToday}
                    onComplete={setCompleting}
                  />
                ))}
                {!list.length && <Empty>No appointments in this chair</Empty>}
              </Lane>
            );
          })}
        </div>
      )}
      <p className="text-muted-foreground text-xs">
        Updates every 15 seconds. Colour strip = doctor. Waiting time runs from
        check-in to being seated.
      </p>

      <ChairsDialog
        open={chairsOpen}
        onOpenChange={setChairsOpen}
        clinicId={clinic?.id}
      />
      <CompleteDialog
        booking={completing}
        onClose={() => setCompleting(null)}
      />
    </div>
  );
}

function Lane({
  title,
  subtitle,
  icon: Icon,
  color,
  busy,
  className,
  children,
}) {
  return (
    <section
      className={cn(
        "bg-muted/30 flex max-h-[calc(100svh-17rem)] min-h-64 shrink-0 flex-col overflow-hidden rounded-2xl border",
        className,
      )}
    >
      <header className="bg-card/70 flex items-center gap-2 border-b px-3 py-2.5">
        <span
          className="flex size-7 items-center justify-center rounded-lg text-white"
          style={{ background: color }}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p
            className={cn(
              "truncate text-xs",
              busy ? "text-sky-600" : "text-muted-foreground",
            )}
          >
            {subtitle}
          </p>
        </div>
      </header>
      <div className="no-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto p-2">
        {children}
      </div>
    </section>
  );
}

function Empty({ children }) {
  return (
    <p className="text-muted-foreground py-6 text-center text-xs">{children}</p>
  );
}

function BookingCard({ b, now, chairs, canManage, isToday, onComplete }) {
  const checkIn = useCheckIn();
  const seat = useSeat();
  const finish = useFinishVisit();
  const undo = useUndoStep();
  const assign = useAssignChair();
  const [chairId, setChairId] = useState(b.chair_id);
  useEffect(() => setChairId(b.chair_id), [b.chair_id]);
  const busy =
    checkIn.isLoading ||
    seat.isLoading ||
    finish.isLoading ||
    undo.isLoading ||
    assign.isLoading;
  const waiting =
    b.stage === "waiting" ? since(b.checked_in_at, now) : b.wait_minutes;
  const inChair =
    b.stage === "in_chair" ? since(b.seated_at, now) : b.chair_minutes;
  const stage = STAGE[b.stage];

  return (
    <article
      className={cn(
        "bg-card relative shrink-0 overflow-hidden rounded-xl border p-3 pl-4 shadow-xs",
        b.stage === "in_chair" && "ring-2 ring-sky-500/40",
        b.stage === "done" && "opacity-75",
      )}
    >
      <span
        className="absolute inset-y-0 left-0 w-1"
        style={{ background: doctorColor(b.doctor_name) }}
        title={b.doctor_name ?? ""}
      />
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <EntityAvatar name={b.patient_name} size="sm" />
          <div className="min-w-0">
            <Link
              href={`/patients/${b.patient_id}`}
              className="block truncate text-sm font-semibold capitalize hover:underline"
            >
              {b.patient_name}
            </Link>
            <p className="text-muted-foreground font-mono text-[11px]">
              {b.patient_phone}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono text-xs font-semibold">{b.slot}</span>
          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  aria-label="Appointment actions"
                >
                  <MoreVertical className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {chairs.map((c) => (
                  <DropdownMenuItem
                    key={c.id}
                    disabled={c.id === b.chair_id}
                    onClick={() => assign.mutate({ id: b.id, chairId: c.id })}
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: c.color }}
                    />{" "}
                    Move to {c.name}
                  </DropdownMenuItem>
                ))}
                {b.chair_id && b.stage !== "in_chair" && (
                  <DropdownMenuItem
                    onClick={() => assign.mutate({ id: b.id, chairId: null })}
                  >
                    Back to waiting room
                  </DropdownMenuItem>
                )}
                {b.stage !== "booked" &&
                  !(b.stage === "done" && b.status === "completed") && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => undo.mutate(b.id)}>
                        <Undo2 className="size-4" /> Undo last step
                      </DropdownMenuItem>
                    </>
                  )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span
          className={cn(
            "rounded-full border px-2 py-0.5 font-medium",
            stage.className,
          )}
        >
          {stage.label}
        </span>
        {b.doctor_name && (
          <span className="text-muted-foreground inline-flex items-center gap-1">
            <Stethoscope className="size-3" /> {b.doctor_name}
          </span>
        )}
        {waiting != null && (
          <span
            className={cn(
              "inline-flex items-center gap-1",
              b.stage === "waiting" && waiting >= 15
                ? "font-semibold text-red-600"
                : "text-muted-foreground",
            )}
          >
            <Clock className="size-3" /> waited {mins(waiting)}
          </span>
        )}
        {inChair != null && (
          <span className="text-muted-foreground">
            · in chair {mins(inChair)}
          </span>
        )}
      </div>

      {canManage && isToday && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {b.stage === "booked" && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              disabled={busy}
              onClick={() => checkIn.mutate(b.id)}
            >
              <UserCheck className="size-3.5" /> Check in
            </Button>
          )}
          {(b.stage === "booked" || b.stage === "waiting") && (
            <div className="flex items-center gap-1">
              {!b.chair_id && (
                <SimpleSelect
                  className="h-7 w-28 text-xs"
                  value={chairId}
                  onChange={setChairId}
                  emptyLabel="Chair…"
                  options={chairs.map((c) => ({ value: c.id, label: c.name }))}
                />
              )}
              <Button
                size="sm"
                className="h-7 text-xs"
                disabled={busy || !(chairId || b.chair_id)}
                onClick={() =>
                  seat.mutate({ id: b.id, chairId: chairId ?? b.chair_id })
                }
              >
                {seat.isLoading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Armchair className="size-3.5" />
                )}{" "}
                Seat
              </Button>
            </div>
          )}
          {b.stage === "in_chair" && (
            <Button
              size="sm"
              className="h-7 text-xs"
              disabled={busy}
              onClick={() => finish.mutate(b.id)}
            >
              Finish visit
            </Button>
          )}
          {b.stage === "done" && b.status === "pending" && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => onComplete(b)}
            >
              Start treatment
            </Button>
          )}
        </div>
      )}
    </article>
  );
}

// Same as "Start" on the appointments list: completes the appointment and
// opens a treatment for the chosen service.
function CompleteDialog({ booking, onClose }) {
  const [serviceId, setServiceId] = useState(null);
  const { data: services = [] } = useQuery({
    queryKey: ["services"],
    queryFn: () => fetchFormattedServices(),
    enabled: !!booking,
  });
  const complete = useCompleteAppointment({ onSuccess: onClose });
  useEffect(() => setServiceId(null), [booking]);
  return (
    <Dialog open={!!booking} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start treatment</DialogTitle>
          <DialogDescription>
            Completes {booking?.patient_name}&apos;s appointment and opens a
            treatment for the service.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>Service</Label>
          <SimpleSelect
            value={serviceId}
            onChange={setServiceId}
            emptyLabel="Choose a service"
            options={services}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!serviceId || complete.isLoading}
            onClick={() => complete.mutate({ id: booking.id, serviceId })}
          >
            {complete.isLoading && <Loader2 className="size-4 animate-spin" />}{" "}
            Start treatment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChairsDialog({ open, onOpenChange, clinicId }) {
  const { data: chairs = [] } = useChairs(open ? clinicId : null, {
    includeArchived: true,
  });
  const create = useCreateChair({ onSuccess: () => setName("") });
  const update = useUpdateChair();
  const [name, setName] = useState("");
  const [color, setColor] = useState("#0ea5e9");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Chairs &amp; cabins</DialogTitle>
          <DialogDescription>
            Each chair gets a column on the board. Archived chairs keep their
            history.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {chairs.map((c) => (
            <li
              key={c.id}
              className="hover:bg-muted/50 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm"
            >
              <input
                type="color"
                value={c.color}
                onChange={(e) =>
                  update.mutate({ id: c.id, color: e.target.value })
                }
                className="size-6 cursor-pointer rounded border"
                aria-label={`Colour for ${c.name}`}
              />
              <span
                className={
                  c.archived_at
                    ? "text-muted-foreground line-through"
                    : "font-medium"
                }
              >
                {c.name}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto h-7 text-xs"
                onClick={() =>
                  update.mutate({ id: c.id, archived: !c.archived_at })
                }
              >
                {c.archived_at ? "Restore" : "Archive"}
              </Button>
            </li>
          ))}
          {!chairs.length && (
            <li className="text-muted-foreground px-2 py-3 text-sm">
              No chairs yet.
            </li>
          )}
        </ul>
        <form
          className="flex gap-2 border-t pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim())
              create.mutate({ clinic_id: clinicId, name: name.trim(), color });
          }}
        >
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 w-9 cursor-pointer rounded border"
            aria-label="New chair colour"
          />
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`Chair ${chairs.filter((c) => !c.archived_at).length + 1}`}
            maxLength={60}
          />
          <Button type="submit" disabled={!name.trim() || create.isLoading}>
            Add
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
