"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  errorMessage,
  useCreateWebhookIntegration,
  useIntegrationProviders,
  useIntegrations,
  usePipelines,
} from "@/hooks/use-leads-module";
import { startFacebookConnect } from "@/services/leads-module-service";
import { SimpleSelect, formatDateTime } from "@/features/leads/components/shared";
import { toast } from "@/lib/toast";

const STATUS = {
  active: { label: "Connected", className: "text-emerald-700 dark:text-emerald-300", icon: CheckCircle2 },
  error: { label: "Errors", className: "text-amber-700 dark:text-amber-300", icon: AlertTriangle },
  needs_reauth: { label: "Reconnect needed", className: "text-red-700 dark:text-red-300", icon: AlertTriangle },
  disabled: { label: "Disconnected", className: "text-muted-foreground", icon: Plug },
};

export function IntegrationStatus({ status }) {
  const s = STATUS[status] ?? STATUS.disabled;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-sm ${s.className}`}>
      <Icon className="h-4 w-4" /> {s.label}
    </span>
  );
}

export default function IntegrationsPage() {
  const params = useSearchParams();
  const { data: providers = [] } = useIntegrationProviders();
  const { data: integrations = [] } = useIntegrations();
  const [webhookProvider, setWebhookProvider] = useState(null);
  const facebookError = params.get("facebook_error");

  const connectFacebook = async () => {
    try {
      const res = await startFacebookConnect();
      window.location.href = res.data.url;
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Lead integrations</h2>
        <p className="text-sm text-muted-foreground">Bring leads in automatically from ads and other tools.</p>
      </div>
      {facebookError && (
        <p className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300">Facebook connection failed: {facebookError}</p>
      )}

      {integrations.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Connected</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {integrations.map((i) => (
              <Link key={i.id} href={`/settings/integrations/${i.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-muted/50">
                <div>
                  <div className="font-medium">{i.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {i.provider} · {i.pipeline_name ? `${i.pipeline_name} → ${i.stage_name}` : "No pipeline chosen"} · last lead{" "}
                    {formatDateTime(i.last_event_at)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {i.errors_7d > 0 && <span className="text-xs text-amber-700 dark:text-amber-300">{i.errors_7d} errors this week</span>}
                  <IntegrationStatus status={i.status} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {providers.map((p) => (
          <Card key={p.key}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{p.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-muted-foreground">{p.description}</p>
              {!p.enabled ? (
                <p className="text-xs text-muted-foreground">
                  Add-on not enabled for this practice.{" "}
                  <Link href="/settings/add-ons" className="underline">
                    Turn it on in Add-ons
                  </Link>
                  .
                </p>
              ) : !p.configured ? (
                <p className="text-xs text-muted-foreground">Not configured on the server yet.</p>
              ) : p.key === "facebook_leads" ? (
                <Button size="sm" onClick={connectFacebook}>
                  Connect Facebook
                </Button>
              ) : p.kind === "webhook" ? (
                <Button size="sm" onClick={() => setWebhookProvider(p)}>
                  Create webhook
                </Button>
              ) : (
                <Link href="/settings/lead-imports" className="text-sm underline">
                  Import leads
                </Link>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <WebhookDialog provider={webhookProvider} onOpenChange={(open) => !open && setWebhookProvider(null)} />
    </div>
  );
}

function WebhookDialog({ provider, onOpenChange }) {
  const { data: pipelines = [] } = usePipelines();
  const [name, setName] = useState("");
  const [pipelineId, setPipelineId] = useState(null);
  const [stageId, setStageId] = useState(null);
  const [googleKey, setGoogleKey] = useState("");
  const create = useCreateWebhookIntegration({ onSuccess: () => onOpenChange(false) });
  const pipeline = pipelines.find((p) => p.id === pipelineId) ?? pipelines.find((p) => p.is_default);
  const isGoogle = provider?.key === "google_ads_lead_form";

  return (
    <Dialog open={!!provider} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{provider?.name}</DialogTitle>
          <DialogDescription>You&apos;ll get a private URL to paste into the other tool.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="wh-name">Name</Label>
            <Input id="wh-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={isGoogle ? "Google Ads – Implants" : "Website contact form"} />
          </div>
          <div className="space-y-1.5">
            <Label>Pipeline</Label>
            <SimpleSelect value={pipeline?.id} onChange={setPipelineId} options={pipelines.map((p) => ({ value: p.id, label: p.name }))} />
          </div>
          <div className="space-y-1.5">
            <Label>Stage</Label>
            <SimpleSelect
              value={stageId ?? pipeline?.stages[0]?.id}
              onChange={setStageId}
              options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
          {isGoogle && (
            <div className="space-y-1.5">
              <Label htmlFor="wh-key">Key (paste the same value into Google Ads)</Label>
              <Input id="wh-key" value={googleKey} onChange={(e) => setGoogleKey(e.target.value)} minLength={8} />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            disabled={!name.trim() || create.isLoading || (isGoogle && googleKey.length < 8)}
            onClick={() =>
              create.mutate({
                provider_key: provider.key,
                name: name.trim(),
                default_pipeline_id: pipeline.id,
                default_stage_id: stageId ?? pipeline.stages[0].id,
                ...(isGoogle ? { google_key: googleKey } : {}),
              })
            }
          >
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
