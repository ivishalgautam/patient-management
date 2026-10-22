"use client";
import { useEffect, useState } from "react";
import {
  Cake,
  CalendarClock,
  Loader2,
  Megaphone,
  Play,
  Plus,
  RotateCcw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCurrentClinic } from "@/hooks/use-accounts";
import {
  useAudienceCount,
  useBroadcasts,
  useCreateBroadcast,
  useMessageSettings,
  usePatientMessageLog,
  useRetryMessages,
  useRulePreview,
  useRunNow,
  useSaveRule,
  useStartBroadcast,
} from "@/hooks/use-patient-messages";
import { formatDay } from "@/features/accounts/lib";
import { cn } from "@/lib/utils";
import MessageContentEditor from "./message-content-editor";
import { DateRangePicker } from "@/components/ui/date-range-picker";

const TABS = [
  ["automatic", "Automatic"],
  ["bulk", "Bulk messages"],
  ["log", "Sent messages"],
];
const STATUS_STYLE = {
  pending: "bg-muted text-muted-foreground",
  sent: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  failed: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  skipped: "bg-muted text-muted-foreground",
  draft: "bg-muted text-muted-foreground",
  sending: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  completed:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};
const KIND_LABEL = {
  recall: "Recall",
  birthday: "Birthday",
  broadcast: "Bulk",
};

function Badge({ status }) {
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
        STATUS_STYLE[status],
      )}
    >
      {status}
    </span>
  );
}

// Patient communications (Dentee's SMS & email notifications, by WhatsApp
// and email): automatic recall / birthday messages, bulk messages, log.
export default function PatientMessagesPage() {
  const [tab, setTab] = useState("automatic");
  const { data: settings } = useMessageSettings();
  const runNow = useRunNow();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            Patient messages
          </h2>
          <p className="text-muted-foreground text-sm">
            Check-up recalls, birthday wishes and messages to many patients, by
            WhatsApp and email.
          </p>
        </div>
        {tab === "automatic" && (
          <Button
            variant="outline"
            disabled={runNow.isLoading}
            onClick={() =>
              window.confirm(
                "Send today's due recall and birthday messages now?",
              ) && runNow.mutate()
            }
          >
            {runNow.isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Play className="size-4" />
            )}{" "}
            Send today&apos;s now
          </Button>
        )}
      </div>

      <div className="flex items-center gap-1 border-b">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px inline-flex h-9 items-center border-b-2 px-3 text-sm font-medium",
              tab === key
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {settings && tab === "automatic" && (
        <div className="space-y-4">
          <RuleCard
            kind="recall"
            title="Check-up recall"
            icon={CalendarClock}
            settings={settings}
          />
          <RuleCard
            kind="birthday"
            title="Birthday wishes"
            icon={Cake}
            settings={settings}
          />
          <p className="text-muted-foreground text-xs">
            Automatic messages go out every morning. Each patient gets each
            message only once.
          </p>
        </div>
      )}
      {settings && tab === "bulk" && <Broadcasts settings={settings} />}
      {tab === "log" && <MessageLog />}
    </div>
  );
}

function RuleCard({ kind, title, icon: Icon, settings }) {
  const rule = settings.rules[kind];
  const [v, setV] = useState(rule);
  const save = useSaveRule();
  const { data: preview } = useRulePreview(kind);
  useEffect(() => setV(rule), [rule]);
  const dirty = JSON.stringify(v) !== JSON.stringify(rule);
  const submit = (patch = {}) => {
    const next = { ...v, ...patch };
    save.mutate({
      kind,
      is_active: next.is_active,
      recall_months: Number(next.recall_months) || 6,
      whatsapp_template_id: next.whatsapp_template_id ?? null,
      variable_mapping: next.variable_mapping ?? [],
      email_subject: next.email_subject || null,
      email_body: next.email_body || null,
    });
  };

  return (
    <section className="bg-card space-y-4 rounded-2xl border p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
            <Icon className="size-5" />
          </span>
          <div>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground text-sm">
              {kind === "recall" ? (
                <>
                  Sent{" "}
                  <Input
                    type="number"
                    min={1}
                    max={36}
                    className="inline-flex h-7 w-16 px-2 text-center"
                    value={v.recall_months}
                    onChange={(e) =>
                      setV({ ...v, recall_months: e.target.value })
                    }
                    aria-label="Months after the last visit"
                  />{" "}
                  months after the last visit, unless the patient already has an
                  appointment.
                </>
              ) : (
                "Sent on the patient's birthday (needs a date of birth on their profile)."
              )}
            </p>
            {preview && (
              <p className="mt-1 text-xs">
                <span className="font-medium">{preview.count}</span> patient
                {preview.count === 1 ? "" : "s"} due today
                {preview.count > 0 &&
                  `: ${preview.patients
                    .slice(0, 5)
                    .map((p) => p.name)
                    .join(", ")}${preview.count > 5 ? "…" : ""}`}
              </p>
            )}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          {v.is_active ? "On" : "Off"}
          <Switch
            checked={v.is_active}
            onCheckedChange={(on) =>
              dirty ? setV({ ...v, is_active: on }) : submit({ is_active: on })
            }
          />
        </label>
      </div>
      <MessageContentEditor
        value={v}
        onChange={setV}
        whatsappReady={settings.whatsapp.active}
        emailReady={settings.email_configured}
        extraPlaceholders={kind === "recall" ? ["{{months}}"] : []}
      />
      <div className="flex justify-end">
        <Button disabled={!dirty || save.isLoading} onClick={() => submit()}>
          {save.isLoading && <Loader2 className="size-4 animate-spin" />} Save
        </Button>
      </div>
    </section>
  );
}

function Broadcasts({ settings }) {
  const { data: broadcasts = [], isLoading } = useBroadcasts();
  const start = useStartBroadcast();
  const retry = useRetryMessages();
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus className="size-4" /> New message
        </Button>
      </div>
      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Message</th>
              <th>Channels</th>
              <th>Status</th>
              <th className="!text-right">Sent</th>
              <th className="!text-right">Failed</th>
              <th>Created</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-muted-foreground p-8 text-center"
                >
                  Loading…
                </td>
              </tr>
            ) : !broadcasts.length ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-muted-foreground p-10 text-center"
                >
                  <Megaphone className="mx-auto mb-2 size-8 opacity-40" /> No
                  bulk messages yet
                </td>
              </tr>
            ) : (
              broadcasts.map((b) => (
                <tr key={b.id} className="[&>td]:px-4 [&>td]:py-2.5">
                  <td className="font-medium">{b.name}</td>
                  <td className="text-muted-foreground text-xs">
                    {[
                      b.whatsapp_template_id && "WhatsApp",
                      b.email_subject && "Email",
                    ]
                      .filter(Boolean)
                      .join(" + ")}
                  </td>
                  <td>
                    <Badge status={b.status} />
                  </td>
                  <td className="text-right tabular-nums">
                    {b.sent}
                    {b.total ? (
                      <span className="text-muted-foreground">
                        {" "}
                        / {b.total}
                      </span>
                    ) : null}
                  </td>
                  <td
                    className={cn(
                      "text-right tabular-nums",
                      b.failed > 0 && "text-red-600",
                    )}
                  >
                    {b.failed}
                  </td>
                  <td className="text-muted-foreground text-xs">
                    {formatDay(b.created_at)}
                  </td>
                  <td className="text-right">
                    {b.status === "draft" && (
                      <Button
                        size="sm"
                        disabled={start.isLoading}
                        onClick={() =>
                          window.confirm(`Send "${b.name}" now?`) &&
                          start.mutate(b.id)
                        }
                      >
                        <Send className="size-3.5" /> Send
                      </Button>
                    )}
                    {b.status === "completed" && b.failed > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={retry.isLoading}
                        onClick={() => retry.mutate({ broadcast_id: b.id })}
                      >
                        <RotateCcw className="size-3.5" /> Retry failed
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <BroadcastDialog
        open={creating}
        onOpenChange={setCreating}
        settings={settings}
      />
    </div>
  );
}

const emptyContent = {
  whatsapp_template_id: null,
  variable_mapping: [],
  email_subject: "",
  email_body: "",
};

function BroadcastDialog({ open, onOpenChange, settings }) {
  const { clinics } = useCurrentClinic();
  const [name, setName] = useState("");
  const [audience, setAudience] = useState({
    clinic_id: null,
    last_visit_from: "",
    last_visit_to: "",
  });
  const [content, setContent] = useState(emptyContent);
  const cleanAudience = {
    clinic_id: audience.clinic_id || null,
    last_visit_from: audience.last_visit_from || null,
    last_visit_to: audience.last_visit_to || null,
  };
  const { data: count } = useAudienceCount(cleanAudience, open);
  const create = useCreateBroadcast({ onSuccess: () => onOpenChange(false) });
  useEffect(() => {
    if (!open) return;
    setName("");
    setAudience({ clinic_id: null, last_visit_from: "", last_visit_to: "" });
    setContent(emptyContent);
  }, [open]);
  const hasChannel =
    content.whatsapp_template_id ||
    (content.email_subject?.trim() && content.email_body?.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>New bulk message</DialogTitle>
          <DialogDescription>
            Saved as a draft; send it from the list when you&apos;re ready.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="bc-name">Name (only your team sees it)</Label>
              <Input
                id="bc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Diwali timings"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Patients of</Label>
              <SimpleSelect
                value={audience.clinic_id}
                onChange={(id) => setAudience({ ...audience, clinic_id: id })}
                emptyLabel="All clinics"
                options={clinics.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Last visit between</Label>
              <div className="flex items-center gap-1.5">
                <DateRangePicker
                  className="w-64"
                  placeholder="Last visit between"
                  startDate={audience.last_visit_from}
                  endDate={audience.last_visit_to}
                  onRangeChange={({ from, to }) =>
                    setAudience((a) => ({
                      ...a,
                      last_visit_from: from,
                      last_visit_to: to,
                    }))
                  }
                />
              </div>
            </div>
          </div>
          {count && (
            <p className="bg-muted/50 rounded-lg px-3 py-2 text-sm">
              <span className="font-semibold">{count.count}</span> patients ·{" "}
              {count.with_phone} reachable on WhatsApp · {count.with_email} with
              an email address
            </p>
          )}
          <MessageContentEditor
            value={content}
            onChange={setContent}
            whatsappReady={settings.whatsapp.active}
            emailReady={settings.email_configured}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!name.trim() || !hasChannel || create.isLoading}
            onClick={() =>
              create.mutate({
                name: name.trim(),
                audience: cleanAudience,
                whatsapp_template_id: content.whatsapp_template_id ?? null,
                variable_mapping: content.variable_mapping ?? [],
                email_subject: content.email_subject || null,
                email_body: content.email_body || null,
              })
            }
          >
            {create.isLoading && <Loader2 className="size-4 animate-spin" />}{" "}
            Save draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MessageLog() {
  const [kind, setKind] = useState(null);
  const [status, setStatus] = useState(null);
  const [page, setPage] = useState(1);
  const { data: res, isLoading } = usePatientMessageLog({
    kind,
    status,
    page,
    limit: 50,
  });
  const retry = useRetryMessages();
  const rows = res?.data ?? [];
  const meta = res?.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
  useEffect(() => setPage(1), [kind, status]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SimpleSelect
          className="w-40"
          value={kind}
          onChange={setKind}
          emptyLabel="All types"
          options={Object.entries(KIND_LABEL).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <SimpleSelect
          className="w-40"
          value={status}
          onChange={setStatus}
          emptyLabel="Any status"
          options={["pending", "sent", "failed"].map((s) => ({
            value: s,
            label: s[0].toUpperCase() + s.slice(1),
          }))}
        />
        {status === "failed" && meta?.total > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={retry.isLoading}
            onClick={() => retry.mutate({})}
          >
            <RotateCcw className="size-3.5" /> Retry all failed
          </Button>
        )}
      </div>
      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Patient</th>
              <th>Type</th>
              <th>Channel</th>
              <th>To</th>
              <th>Status</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted-foreground p-8 text-center"
                >
                  Loading…
                </td>
              </tr>
            ) : !rows.length ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted-foreground p-10 text-center"
                >
                  Nothing sent yet
                </td>
              </tr>
            ) : (
              rows.map((m) => (
                <tr key={m.id} className="[&>td]:px-4 [&>td]:py-2">
                  <td className="font-medium capitalize">{m.patient_name}</td>
                  <td>{KIND_LABEL[m.kind]}</td>
                  <td className="capitalize">{m.channel}</td>
                  <td className="text-muted-foreground font-mono text-xs">
                    {m.to_address}
                  </td>
                  <td>
                    <Badge status={m.status} />
                    {m.error && (
                      <p
                        className="text-muted-foreground mt-0.5 max-w-64 truncate text-xs"
                        title={m.error}
                      >
                        {m.error}
                      </p>
                    )}
                  </td>
                  <td className="text-muted-foreground text-xs whitespace-nowrap">
                    {new Date(m.sent_at ?? m.created_at).toLocaleString(
                      "en-IN",
                      { dateStyle: "medium", timeStyle: "short" },
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-2 text-sm">
            <span className="text-muted-foreground">
              Page {page} of {pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
