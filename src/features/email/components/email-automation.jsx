"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { NONE, SimpleSelect, formatDateTime } from "@/features/leads/components/shared";
import { usePipelines } from "@/hooks/use-leads-module";
import {
  useCreateEmailRule,
  useDeleteEmailRule,
  useEmailAccounts,
  useEmailRules,
  useEmailRuns,
  useEmailTemplates,
  useEmailTriggers,
  useUpdateEmailRule,
} from "@/hooks/use-email";
import { cn } from "@/lib/utils";

const RUN_STYLE = { sent: "text-emerald-700 dark:text-emerald-300", failed: "text-destructive", skipped: "text-muted-foreground" };

const describe = (r) =>
  r.trigger_type === "stage_reached"
    ? `When a lead reaches ${r.stage_name ?? "a stage"}${r.pipeline_name ? ` (${r.pipeline_name})` : ""}`
    : `When a new lead is created${r.pipeline_name ? ` in ${r.pipeline_name}` : ""}`;

// Email automation: rules that send a template on lead events, and the log.
export default function EmailAutomation() {
  const [editing, setEditing] = useState(null); // null | "new" | rule
  const [tab, setTab] = useState("rules");
  const { data: rules = [], isLoading } = useEmailRules();
  const update = useUpdateEmailRule();
  const remove = useDeleteEmailRule();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Email automation</h2>
          <p className="text-muted-foreground text-sm">Send a template by itself when a lead comes in or moves to a stage. Each lead gets it once per event.</p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4" /> New automation
        </Button>
      </div>

      <div className="bg-muted/60 inline-flex gap-0.5 rounded-lg border p-1">
        {[
          ["rules", "Automations"],
          ["runs", "History"],
        ].map(([key, label]) => (
          <Button key={key} size="sm" variant={tab === key ? "default" : "ghost"} className="h-7 rounded-md px-3 text-xs" onClick={() => setTab(key)}>
            {label}
          </Button>
        ))}
      </div>

      {tab === "runs" ? (
        <RunLog />
      ) : isLoading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : !rules.length ? (
        <div className="bg-card text-muted-foreground rounded-2xl border p-10 text-center text-sm">
          <Zap className="mx-auto mb-2 size-8 opacity-40" />
          No automations yet. For example: send a welcome email to every new lead.
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rules.map((r) => (
            <div key={r.id} className={cn("bg-card space-y-2 rounded-2xl border p-4 shadow-xs", !r.is_active && "opacity-70")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.name}</p>
                  <p className="text-muted-foreground text-sm">{describe(r)}</p>
                  <p className="text-sm">
                    Send <span className="font-medium">{r.template_name}</span>
                    {r.account_email ? <span className="text-muted-foreground"> from {r.account_email}</span> : null}
                  </p>
                </div>
                <Switch checked={r.is_active} onCheckedChange={(is_active) => update.mutate({ id: r.id, is_active })} aria-label="Active" />
              </div>
              <div className="flex items-center justify-between border-t pt-2">
                <span className="text-muted-foreground text-xs">
                  {r.sent_count} sent{r.failed_count ? ` · ${r.failed_count} failed` : ""}
                  {r.last_run_at ? ` · last ${formatDateTime(r.last_run_at)}` : ""}
                </span>
                <div className="flex gap-0.5">
                  <Button size="icon" variant="ghost" className="size-7" aria-label="Edit" onClick={() => setEditing(r)}>
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="hover:text-destructive size-7"
                    aria-label="Delete"
                    onClick={() => window.confirm(`Delete "${r.name}"?`) && remove.mutate(r.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <RuleDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} rule={editing === "new" ? null : editing} />
    </div>
  );
}

function RuleDialog({ open, onOpenChange, rule }) {
  const blank = { name: "", trigger_type: "lead_created", pipeline_id: null, stage_id: null, template_id: null, account_id: null, is_active: true };
  const [v, setV] = useState(blank);
  const { data: triggers = [] } = useEmailTriggers();
  const { data: pipelines = [] } = usePipelines();
  const { data: templates = [] } = useEmailTemplates({ active: "true" });
  const { data: accounts = [] } = useEmailAccounts();
  const create = useCreateEmailRule({ onSuccess: () => onOpenChange(false) });
  const update = useUpdateEmailRule({ onSuccess: () => onOpenChange(false) });
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const pipeline = pipelines.find((p) => p.id === v.pipeline_id);
  const busy = create.isLoading || update.isLoading;

  useEffect(() => {
    if (!open) return;
    setV(
      rule
        ? {
            name: rule.name,
            trigger_type: rule.trigger_type,
            pipeline_id: rule.pipeline_id,
            stage_id: rule.stage_id,
            template_id: rule.template_id,
            account_id: rule.account_id,
            is_active: rule.is_active,
          }
        : blank,
    );
  }, [open, rule]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => {
    e.preventDefault();
    const body = { ...v, name: v.name.trim(), stage_id: v.trigger_type === "stage_reached" ? v.stage_id : null };
    if (rule) update.mutate({ id: rule.id, ...body });
    else create.mutate(body);
  };
  const valid = v.name.trim() && v.template_id && (v.trigger_type !== "stage_reached" || v.stage_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{rule ? "Edit automation" : "New automation"}</DialogTitle>
          <DialogDescription>Leads without an email address are skipped.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ar-name">Name</Label>
            <Input id="ar-name" value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Welcome new leads" maxLength={255} required />
          </div>
          <div className="space-y-1.5">
            <Label>When</Label>
            <SimpleSelect value={v.trigger_type} onChange={(trigger_type) => set({ trigger_type: trigger_type ?? "lead_created" })} options={triggers} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Pipeline</Label>
              <SimpleSelect
                value={v.pipeline_id}
                onChange={(pipeline_id) => set({ pipeline_id, stage_id: null })}
                emptyValue={NONE}
                emptyLabel={v.trigger_type === "stage_reached" ? "Choose a pipeline" : "Any pipeline"}
                options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            {v.trigger_type === "stage_reached" && (
              <div className="space-y-1.5">
                <Label>Stage</Label>
                <SimpleSelect
                  value={v.stage_id}
                  onChange={(stage_id) => set({ stage_id })}
                  placeholder={pipeline ? "Choose a stage" : "Pick a pipeline first"}
                  options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Send template</Label>
              <SimpleSelect value={v.template_id} onChange={(template_id) => set({ template_id })} placeholder="Choose a template" options={templates.map((t) => ({ value: t.id, label: t.name }))} />
            </div>
            <div className="space-y-1.5">
              <Label>From</Label>
              <SimpleSelect
                value={v.account_id}
                onChange={(account_id) => set({ account_id })}
                emptyValue={NONE}
                emptyLabel="Default account"
                options={accounts.filter((a) => a.status !== "paused").map((a) => ({ value: a.id, label: a.email_address }))}
              />
            </div>
          </div>
          {!templates.length && (
            <p className="text-muted-foreground text-xs">
              <Link href="/email/templates/new" className="underline">
                Create an email template
              </Link>{" "}
              first.
            </p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={v.is_active} onCheckedChange={(is_active) => set({ is_active })} /> Active
          </label>
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || busy}>
              {busy && <Loader2 className="size-4 animate-spin" />} Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RunLog() {
  const [page, setPage] = useState(1);
  const { data: res, isLoading } = useEmailRuns({ page, limit: 50 });
  const runs = res?.data ?? [];
  const pages = Math.max(1, Math.ceil((res?.meta?.total ?? 0) / 50));

  return (
    <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-xs">
            <tr className="[&>th]:px-3 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>When</th>
              <th>Automation</th>
              <th>Lead</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="text-muted-foreground p-8 text-center">
                  Loading…
                </td>
              </tr>
            ) : !runs.length ? (
              <tr>
                <td colSpan={4} className="text-muted-foreground p-8 text-center">
                  Nothing has run yet
                </td>
              </tr>
            ) : (
              runs.map((x) => (
                <tr key={x.id} className="[&>td]:px-3 [&>td]:py-2">
                  <td className="text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(x.created_at)}</td>
                  <td>{x.rule_name}</td>
                  <td>
                    {x.lead_id ? (
                      <Link href={`/leads/${x.lead_id}`} className="hover:underline">
                        {x.lead_name ?? "Lead"}
                      </Link>
                    ) : (
                      "—"
                    )}
                    {x.lead_email && <p className="text-muted-foreground text-xs">{x.lead_email}</p>}
                  </td>
                  <td className={cn("text-xs capitalize", RUN_STYLE[x.status])}>
                    {x.status}
                    {x.error_message && <p className="text-muted-foreground normal-case">{x.error_message}</p>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t p-2 text-xs">
          <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          Page {page} of {pages}
          <Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
