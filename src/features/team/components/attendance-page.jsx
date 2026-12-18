"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { errorMessage } from "@/hooks/use-leads-module";
import { downloadAttendance, getAttendanceMonth, setAttendanceDay } from "@/services/team-service";

const thisMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
const shift = (ym, n) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
const monthLabel = (ym) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const weekday = (iso) => new Date(`${iso}T00:00:00`).getDay();

// Month grid: one row per team member, one cell per day. Click a cell to correct it.
export default function AttendancePage() {
  const { clinic } = useCurrentClinic();
  const [month, setMonth] = useState(thisMonth);
  const [editing, setEditing] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["attendance-month", clinic?.id, month],
    queryFn: () => getAttendanceMonth(clinic.id, month),
    enabled: !!clinic?.id,
    select: (r) => r.data,
  });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  if (!clinic) return <p className="text-sm text-muted-foreground">Pick a clinic in the header.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth((m) => shift(m, -1))}>
          <ChevronLeft />
        </Button>
        <p className="min-w-40 text-center font-semibold">{monthLabel(month)}</p>
        <Button variant="outline" size="icon" aria-label="Next month" disabled={month >= thisMonth()} onClick={() => setMonth((m) => shift(m, 1))}>
          <ChevronRight />
        </Button>
        <Button
          variant="outline"
          className="ml-auto"
          disabled={downloading}
          onClick={async () => {
            setDownloading(true);
            try {
              await downloadAttendance(clinic.id, month);
            } catch (e) {
              toast.error(e.message);
            } finally {
              setDownloading(false);
            }
          }}
        >
          {downloading ? <Loader2 className="animate-spin" /> : <Download />} Excel
        </Button>
      </div>

      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : data.people.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No staff yet. Team members check in from the button at the top of the screen.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="sticky left-0 z-10 min-w-40 bg-card px-3 py-2 text-left font-medium">Team member</th>
                {data.days.map((d) => (
                  <th key={d} className={`min-w-12 px-1 py-2 text-center font-medium ${weekday(d) === 0 ? "text-rose-500" : ""} ${d === today ? "bg-primary/10" : ""}`}>
                    {Number(d.slice(8))}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-medium">Days</th>
                <th className="px-3 py-2 text-right font-medium">Hours</th>
              </tr>
            </thead>
            <tbody>
              {data.people.map((p) => (
                <tr key={p.user_id} className="border-t">
                  <td className="sticky left-0 z-10 bg-card px-3 py-2">
                    <p className="font-medium capitalize">{p.name}</p>
                    <p className="text-muted-foreground capitalize">{p.role}</p>
                  </td>
                  {data.days.map((d) => {
                    const r = p.days[d];
                    const future = d > today;
                    return (
                      <td key={d} className={`p-0.5 text-center ${d === today ? "bg-primary/10" : ""}`}>
                        <button
                          type="button"
                          disabled={future}
                          onClick={() => setEditing({ person: p, date: d, record: r })}
                          className={`h-10 w-full rounded leading-tight tabular-nums ${
                            r ? (r.check_out ? "bg-emerald-500/15 hover:bg-emerald-500/25" : "bg-amber-500/20 hover:bg-amber-500/30") : future ? "" : "hover:bg-muted"
                          }`}
                          title={r ? `${r.in_time} – ${r.out_time ?? "not checked out"}${r.note ? ` · ${r.note}` : ""}` : `Add ${p.name}'s attendance`}
                        >
                          {r ? (
                            <>
                              <span className="block">{r.in_time}</span>
                              <span className="block text-muted-foreground">{r.out_time ?? "–"}</span>
                            </>
                          ) : weekday(d) === 0 || future ? null : (
                            <span className="text-muted-foreground/50">·</span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{p.present}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{p.hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded bg-emerald-500/30" /> Checked in and out
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded bg-amber-500/40" /> Not checked out
        </span>
        <span>Click a day to correct it.</span>
      </p>
      {editing ? <EditDay key={`${editing.person.user_id}-${editing.date}`} editing={editing} clinicId={clinic.id} month={month} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

function EditDay({ editing, clinicId, month, onClose }) {
  const queryClient = useQueryClient();
  const r = editing.record;
  const [checkInTime, setCheckIn] = useState(r?.in_time ?? "09:30");
  const [checkOutTime, setCheckOut] = useState(r?.out_time ?? "");
  const [note, setNote] = useState(r?.note ?? "");
  const save = useMutation({
    mutationFn: (clear) =>
      setAttendanceDay({
        clinic_id: clinicId,
        user_id: editing.person.user_id,
        work_date: editing.date,
        check_in: clear ? null : checkInTime,
        check_out: clear ? null : checkOutTime || null,
        note: note.trim() || null,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries(["attendance-month", clinicId, month]);
      toast.success(res.message);
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const date = new Date(`${editing.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="capitalize">{editing.person.name}</DialogTitle>
          <DialogDescription>{date}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(false);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="att-in">In</Label>
              <Input id="att-in" type="time" value={checkInTime} onChange={(e) => setCheckIn(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="att-out">Out</Label>
              <Input id="att-out" type="time" value={checkOutTime} onChange={(e) => setCheckOut(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="att-note">Note</Label>
            <Input id="att-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Half day, forgot to check in" />
          </div>
          {r?.check_in_ip ? <p className="text-xs text-muted-foreground">Checked in from {r.check_in_ip}</p> : null}
          <div className="flex justify-between gap-2">
            {r ? (
              <Button type="button" variant="ghost" className="text-destructive" disabled={save.isLoading} onClick={() => save.mutate(true)}>
                Mark absent
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={save.isLoading}>
              {save.isLoading && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
