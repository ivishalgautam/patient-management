"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useCheckIntegration,
  useCustomFields,
  useDisconnectIntegration,
  useIntegration,
  useIntegrationEvents,
  usePipelines,
  useRetryEvent,
  useRotateToken,
  useSyncIntegration,
  useUpdateIntegration,
} from "@/hooks/use-leads-module";
import { SimpleSelect, formatDateTime } from "@/features/leads/components/shared";
import { Switch } from "@/components/ui/switch";
import { IntegrationStatus } from "./integrations-page";

const CORE_TARGETS = [
  ["full_name", "Full name"],
  ["first_name", "First name"],
  ["last_name", "Last name"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["notes", "Notes"],
  ["ignore", "Ignore"],
];

export default function IntegrationDetail({ id }) {
  const { data: integration } = useIntegration(id);
  const { data: pipelines = [] } = usePipelines();
  const { data: fields = [] } = useCustomFields();
  const save = useUpdateIntegration();
  const rotate = useRotateToken();
  const sync = useSyncIntegration();
  const check = useCheckIntegration();
  const disconnect = useDisconnectIntegration();
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (integration) {
      setDraft({
        default_pipeline_id: integration.default_pipeline_id,
        default_stage_id: integration.default_stage_id,
        dedupe_policy: integration.dedupe_policy,
        mapping: Object.entries(integration.field_mapping ?? {}),
      });
    }
  }, [integration]);

  if (!integration || !draft) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const pipeline = pipelines.find((p) => p.id === draft.default_pipeline_id);
  const targets = [...CORE_TARGETS, ...fields.map((f) => [`cf:${f.key}`, `Custom: ${f.label}`])];
  const copy = (text) => navigator.clipboard.writeText(text).then(() => toast.success("Copied."));
  const isFacebook = integration.provider_key === "facebook_leads";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Link href="/settings/integrations" className="text-sm text-muted-foreground hover:underline">
            ← Lead integrations
          </Link>
          <h2 className="text-2xl font-bold tracking-tight">{integration.name}</h2>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <IntegrationStatus status={integration.status} />
            <span>Last lead {formatDateTime(integration.last_event_at)}</span>
            {isFacebook && <span>Last sync {formatDateTime(integration.last_synced_at)}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isFacebook && (
            <>
              <Button size="sm" variant="outline" onClick={() => sync.mutate(id)}>
                Sync now
              </Button>
              <Button size="sm" variant="outline" onClick={() => check.mutate(id)}>
                Check connection
              </Button>
            </>
          )}
          {integration.status !== "disabled" && (
            <Button size="sm" variant="outline" onClick={() => window.confirm("Disconnect? Stored tokens will be deleted.") && disconnect.mutate(id)}>
              Disconnect
            </Button>
          )}
        </div>
      </div>

      {(integration.status === "needs_reauth" || integration.token_expiring_soon) && isFacebook && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {integration.status === "needs_reauth"
            ? "Facebook access was revoked or expired. "
            : `Facebook access expires on ${formatDateTime(integration.token_expires_at)}. `}
          <Link href="/settings/integrations" className="font-medium underline">
            Reconnect Facebook
          </Link>
        </div>
      )}
      {integration.last_error && integration.status !== "needs_reauth" && (
        <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-300">Last error: {integration.last_error}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Where leads go</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {integration.webhook_url && (
              <div className="space-y-1">
                <Label>Webhook URL</Label>
                <div className="flex gap-2">
                  <Input readOnly value={integration.webhook_url} className="font-mono text-xs" />
                  <Button size="sm" variant="outline" onClick={() => copy(integration.webhook_url)} aria-label="Copy URL">
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <button type="button" className="text-xs underline" onClick={() => window.confirm("The old URL will stop working. Continue?") && rotate.mutate(id)}>
                  Generate a new URL
                </button>
              </div>
            )}
            {isFacebook && (
              <p className="text-muted-foreground">
                Page: {integration.account_ref?.page_name} · Forms:{" "}
                {integration.account_ref?.forms?.length ? integration.account_ref.forms.map((f) => f.name).join(", ") : "all"}
              </p>
            )}
            {integration.provider_key === "google_ads_lead_form" && <GoogleSettings integration={integration} />}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Pipeline</Label>
                <SimpleSelect
                  value={draft.default_pipeline_id}
                  onChange={(v) => {
                    const p = pipelines.find((x) => x.id === v);
                    setDraft({ ...draft, default_pipeline_id: v, default_stage_id: p?.stages[0]?.id });
                  }}
                  options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Stage</Label>
                <SimpleSelect
                  value={draft.default_stage_id}
                  onChange={(v) => setDraft({ ...draft, default_stage_id: v })}
                  options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>When the person already exists</Label>
              <SimpleSelect
                value={draft.dedupe_policy}
                onChange={(v) => setDraft({ ...draft, dedupe_policy: v ?? "merge" })}
                options={[
                  { value: "merge", label: "Add to the existing open lead" },
                  { value: "create_flagged", label: "Create a new lead, flagged as duplicate" },
                  { value: "skip", label: "Ignore the new lead" },
                ]}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Field mapping</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-xs text-muted-foreground">
              Name, phone and email are detected automatically; answers matching a custom field key fill it. Map anything else here;
              unmapped answers are kept in the lead&apos;s notes.
            </p>
            {draft.mapping.map(([source, target], index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  className="h-8"
                  placeholder="Question key, e.g. which_treatment?"
                  value={source}
                  onChange={(e) =>
                    setDraft({ ...draft, mapping: draft.mapping.map((m, i) => (i === index ? [e.target.value, m[1]] : m)) })
                  }
                />
                <span>→</span>
                <div className="w-56 shrink-0">
                  <SimpleSelect
                    value={target}
                    onChange={(v) =>
                      setDraft({ ...draft, mapping: draft.mapping.map((m, i) => (i === index ? [m[0], v ?? "ignore"] : m)) })
                    }
                    options={targets.map(([value, label]) => ({ value, label }))}
                  />
                </div>
                <Button size="sm" variant="ghost" onClick={() => setDraft({ ...draft, mapping: draft.mapping.filter((_, i) => i !== index) })} aria-label="Remove">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => setDraft({ ...draft, mapping: [...draft.mapping, ["", "notes"]] })}>
              <Plus className="mr-1 h-4 w-4" /> Add mapping
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button
          disabled={save.isLoading}
          onClick={() =>
            save.mutate({
              id,
              default_pipeline_id: draft.default_pipeline_id,
              default_stage_id: draft.default_stage_id,
              dedupe_policy: draft.dedupe_policy,
              field_mapping: Object.fromEntries(draft.mapping.filter(([s]) => s.trim())),
            })
          }
        >
          Save settings
        </Button>
      </div>

      <EventsLog id={id} />
    </div>
  );
}

function EventsLog({ id }) {
  const [status, setStatus] = useState(null);
  const [page, setPage] = useState(1);
  const { data } = useIntegrationEvents(id, { status, page, limit: 20 });
  const retry = useRetryEvent();
  const events = data?.data ?? [];
  const meta = data?.meta;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">Integration log</CardTitle>
        <div className="w-40">
          <SimpleSelect
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            emptyLabel="All events"
            options={["processed", "duplicate", "error", "queued", "ignored"].map((s) => ({ value: s, label: s }))}
          />
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>Lead</TableHead>
              <TableHead>Details</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                  Nothing received yet.
                </TableCell>
              </TableRow>
            )}
            {events.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(e.created_at)}</TableCell>
                <TableCell className="text-xs">{e.direction}</TableCell>
                <TableCell className="text-xs">{e.status}</TableCell>
                <TableCell className="text-xs">
                  {e.lead_id ? (
                    <Link href={`/leads/${e.lead_id}`} className="underline">
                      Open
                    </Link>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="max-w-sm truncate text-xs text-muted-foreground" title={e.error_message ?? ""}>
                  {e.error_message ?? ""}
                </TableCell>
                <TableCell className="text-right">
                  {e.status === "error" && e.replayable && (
                    <Button size="sm" variant="outline" onClick={() => retry.mutate({ id, eventId: e.id })}>
                      Retry
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {meta && meta.total > meta.limit && (
          <div className="flex justify-end gap-2 pt-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page * meta.limit >= meta.total} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Google Ads: paste the webhook URL and this key into the lead form's
// "Webhook integration" settings, then use "Send test data".
function GoogleSettings({ integration }) {
  const save = useUpdateIntegration();
  const [key, setKey] = useState("");
  return (
    <div className="space-y-2 rounded-md border bg-muted/50 p-3">
      <p className="text-xs text-muted-foreground">
        In Google Ads, open the lead form → Webhook integration, paste the URL above and your key, then click “Send test data”. The test
        shows up in the log below.
      </p>
      <div className="flex gap-2">
        <Input value={key} onChange={(e) => setKey(e.target.value)} placeholder="New key (min. 8 characters)" aria-label="New Google key" />
        <Button
          size="sm"
          variant="outline"
          disabled={key.length < 8 || save.isLoading}
          onClick={() => save.mutate({ id: integration.id, google_key: key }, { onSuccess: () => setKey("") })}
        >
          Change key
        </Button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={!!integration.account_ref?.accept_test_leads}
          onCheckedChange={(checked) => save.mutate({ id: integration.id, accept_test_leads: checked })}
        />
        Add Google test leads as real leads
      </label>
    </div>
  );
}
