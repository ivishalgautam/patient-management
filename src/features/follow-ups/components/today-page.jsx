"use client";
import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Cake, Check, ClipboardCheck, IndianRupee, MessageCircle, Phone, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { daysFromNow, useFollowUps, useToday, useUpdateFollowUp } from "@/hooks/use-follow-ups";
import { rupee } from "@/lib/intl";
import { cn } from "@/lib/utils";
import FollowUpDialog from "./follow-up-dialog";

const phoneOf = (row) => `${row.country_code || "91"}${row.mobile_number ?? ""}`.replace(/\D/g, "");
const patientHref = (id) => `/patients/${id}`;
const dayLabel = (iso, today) => {
  if (iso === today) return "Today";
  const days = Math.round((new Date(`${today}T00:00:00`) - new Date(`${iso}T00:00:00`)) / 86400000);
  if (days > 0) return days === 1 ? "Yesterday" : `${days} days late`;
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function TodayPage() {
  const { clinic } = useCurrentClinic();
  const { data, isLoading } = useToday(clinic?.id);
  const [showUpcoming, setShowUpcoming] = useState(false);
  const upcoming = useFollowUps({ clinic_id: clinic?.id, due: "upcoming" }, { enabled: showUpcoming && !!clinic?.id });

  if (!clinic) return <p className="text-sm text-muted-foreground">Pick a clinic in the header.</p>;
  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const counts = [
    { label: "Appointments", value: data.appointments.length },
    { label: "Follow-ups due", value: data.follow_ups.length, alert: data.follow_ups.some((f) => f.due_date < data.date) },
    { label: "Plans to chase", value: data.approvals.length },
    { label: "Dues to collect", value: data.dues.length },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {counts.map((c) => (
          <div key={c.label} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className={cn("mt-1 text-3xl font-semibold tabular-nums", c.alert && "text-destructive")}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          icon={<CalendarClock />}
          title="Follow-ups"
          empty="No follow-ups due. Add them from a patient's page."
          action={
            <Button size="sm" variant="ghost" onClick={() => setShowUpcoming((v) => !v)}>
              {showUpcoming ? "Hide upcoming" : "Show upcoming"}
            </Button>
          }
        >
          {data.follow_ups.map((f) => (
            <FollowUpRow key={f.id} item={f} today={data.date} />
          ))}
          {showUpcoming ? (
            <>
              <li className="bg-muted/40 px-4 py-1.5 text-xs font-medium text-muted-foreground">Upcoming</li>
              {(upcoming.data ?? []).map((f) => (
                <FollowUpRow key={f.id} item={f} today={data.date} />
              ))}
              {upcoming.data && !upcoming.data.length ? <li className="px-4 py-3 text-sm text-muted-foreground">Nothing upcoming.</li> : null}
            </>
          ) : null}
        </Section>

        <Section icon={<Stethoscope />} title="Appointments" empty="No appointments today.">
          {data.appointments.map((a) => (
            <Row
              key={a.id}
              lead={<span className="w-12 font-semibold tabular-nums">{a.slot}</span>}
              title={<Link href={patientHref(a.patient_id)} className="hover:underline">{a.patient_name}</Link>}
              sub={a.doctor_name ? `with ${a.doctor_name}` : null}
              right={<Badge variant={a.status === "completed" ? "default" : "outline"}>{a.status === "completed" ? "Done" : "Booked"}</Badge>}
            />
          ))}
        </Section>

        <Section icon={<ClipboardCheck />} title="Treatment plans to chase" empty="No plans waiting on patients.">
          {data.approvals.map((a) => (
            <Row
              key={a.id}
              title={<Link href={patientHref(a.patient_id)} className="hover:underline">{a.patient_name}</Link>}
              sub={
                a.status === "declined"
                  ? `Declined ${rupee.format(a.total)}${a.decline_reason ? `: “${a.decline_reason}”` : ""}`
                  : `${rupee.format(a.total)} sent ${new Date(a.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, not answered`
              }
              right={<ContactButtons row={a} />}
            />
          ))}
        </Section>

        <Section icon={<IndianRupee />} title="Collect from today's patients" empty="Nobody seen today owes anything.">
          {data.dues.map((d) => (
            <Row
              key={d.patient_id}
              title={<Link href={patientHref(d.patient_id)} className="hover:underline">{d.patient_name}</Link>}
              right={<span className="font-semibold tabular-nums">{rupee.format(d.due)}</span>}
            />
          ))}
        </Section>

        {data.birthdays.length ? (
          <Section icon={<Cake />} title="Birthdays">
            {data.birthdays.map((b) => (
              <Row
                key={b.patient_id}
                title={<Link href={patientHref(b.patient_id)} className="hover:underline">{b.patient_name}</Link>}
                sub={b.age ? `Turns ${b.age}` : null}
                right={
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={`https://wa.me/${phoneOf(b)}?text=${encodeURIComponent(`Happy birthday, ${b.patient_name.split(" ")[0]}! Best wishes from all of us at ${clinic.name}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle /> Wish
                    </a>
                  </Button>
                }
              />
            ))}
          </Section>
        ) : null}
      </div>
    </div>
  );
}

function FollowUpRow({ item, today }) {
  const [editing, setEditing] = useState(false);
  const update = useUpdateFollowUp();
  const late = item.due_date < today;
  return (
    <>
      <Row
        lead={<span className={cn("w-24 text-xs font-medium", late ? "text-destructive" : "text-muted-foreground")}>{dayLabel(item.due_date, today)}</span>}
        title={
          <>
            <Link href={patientHref(item.patient_id)} className="hover:underline">
              {item.patient_name}
            </Link>
            <span className="font-normal text-muted-foreground"> · {item.reason}</span>
          </>
        }
        sub={item.notes}
        right={
          <div className="flex items-center gap-1">
            <ContactButtons row={item} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost">
                  Later
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {[1, 3, 7, 30].map((n) => (
                  <DropdownMenuItem key={n} onClick={() => update.mutate({ id: item.id, due_date: daysFromNow(n) })}>
                    {n === 1 ? "Tomorrow" : `In ${n} days`}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onClick={() => setEditing(true)}>Edit…</DropdownMenuItem>
                <DropdownMenuItem onClick={() => update.mutate({ id: item.id, status: "cancelled" })}>Cancel follow-up</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" onClick={() => update.mutate({ id: item.id, status: "done" })} disabled={update.isLoading}>
              <Check /> Done
            </Button>
          </div>
        }
      />
      {editing ? <FollowUpDialog open onOpenChange={setEditing} followUp={item} /> : null}
    </>
  );
}

function ContactButtons({ row }) {
  const phone = phoneOf(row);
  if (phone.length < 10) return null;
  return (
    <>
      <Button size="icon" variant="ghost" asChild aria-label={`Call ${row.patient_name}`}>
        <a href={`tel:+${phone}`}>
          <Phone />
        </a>
      </Button>
      <Button size="icon" variant="ghost" asChild aria-label={`WhatsApp ${row.patient_name}`}>
        <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
          <MessageCircle />
        </a>
      </Button>
    </>
  );
}

function Section({ icon, title, empty, action, children }) {
  const items = [children].flat(2).filter(Boolean);
  return (
    <section className="rounded-xl border bg-card">
      <header className="flex items-center gap-2 border-b px-4 py-3 [&>svg]:size-4 [&>svg]:text-muted-foreground">
        {icon}
        <h2 className="font-semibold">{title}</h2>
        <div className="ml-auto">{action}</div>
      </header>
      {items.length ? <ul className="divide-y">{children}</ul> : <p className="px-4 py-6 text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

function Row({ lead, title, sub, right }) {
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 text-sm">
      {lead}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        {sub ? <p className="truncate text-xs text-muted-foreground">{sub}</p> : null}
      </div>
      {right}
    </li>
  );
}
