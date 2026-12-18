"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Loader2, Unplug } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { usePipelines } from "@/hooks/use-leads-module";
import { useDisconnectWhatsapp, useSaveWhatsappSettings, useWhatsappSettings } from "@/hooks/use-whatsapp";
import { SimpleSelect } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";

const blank = {
  phone_number_id: "",
  waba_id: "",
  access_token: "",
  is_active: true,
  create_leads_from_inbound: true,
  default_pipeline_id: null,
  default_stage_id: null,
};

// Connect a WhatsApp Cloud API number (BW Task's WhatsApp settings).
export default function WhatsappSettings() {
  const { data: settings, isLoading } = useWhatsappSettings();
  const { data: pipelines = [] } = usePipelines();
  const save = useSaveWhatsappSettings();
  const disconnect = useDisconnectWhatsapp();
  const [v, setV] = useState(blank);
  const account = settings?.account;
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));

  useEffect(() => {
    if (!account) return setV(blank);
    setV({
      phone_number_id: account.phone_number_id ?? "",
      waba_id: account.waba_id ?? "",
      access_token: "",
      is_active: account.is_active,
      create_leads_from_inbound: account.create_leads_from_inbound,
      default_pipeline_id: account.default_pipeline_id,
      default_stage_id: account.default_stage_id,
    });
  }, [account]);

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading…</p>;

  const pipeline = pipelines.find((p) => p.id === v.default_pipeline_id);
  const submit = (e) => {
    e.preventDefault();
    const { access_token, ...rest } = v;
    save.mutate({ ...rest, ...(access_token.trim() ? { access_token: access_token.trim() } : {}) });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <form onSubmit={submit} className="bg-card space-y-5 rounded-2xl border p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">WhatsApp Business number</h3>
            <p className="text-muted-foreground text-sm">From Meta&apos;s WhatsApp › API setup page.</p>
          </div>
          {account && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                account.is_active ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground",
              )}
            >
              {account.is_active ? <Check className="size-3" /> : null}
              {account.is_active ? "Connected" : "Paused"}
            </span>
          )}
        </div>
        {account?.display_phone_number && (
          <div className="bg-muted/50 rounded-xl px-3 py-2 text-sm">
            <span className="font-medium">{account.verified_name ?? "WhatsApp number"}</span>
            <span className="text-muted-foreground ml-2 font-mono">{account.display_phone_number}</span>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="wa-phone-id">Phone number ID</Label>
            <Input id="wa-phone-id" value={v.phone_number_id} onChange={(e) => set({ phone_number_id: e.target.value })} inputMode="numeric" autoComplete="off" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-waba-id">WhatsApp Business Account ID</Label>
            <Input id="wa-waba-id" value={v.waba_id} onChange={(e) => set({ waba_id: e.target.value })} inputMode="numeric" autoComplete="off" required />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="wa-token">Access token</Label>
          <Input
            id="wa-token"
            type="password"
            autoComplete="new-password"
            value={v.access_token}
            onChange={(e) => set({ access_token: e.target.value })}
            placeholder={account?.has_access_token ? "Saved — leave blank to keep it" : "Permanent system user token"}
            required={!account?.has_access_token}
          />
          <p className="text-muted-foreground text-xs">Stored encrypted. Use a permanent system-user token with whatsapp_business_messaging and whatsapp_business_management.</p>
        </div>

        <div className="divide-y rounded-xl border">
          <ToggleRow
            label="Active"
            description="Pause to stop sending and receiving without losing the setup."
            checked={v.is_active}
            onChange={(is_active) => set({ is_active })}
          />
          <ToggleRow
            label="Create leads from new chats"
            description="A message from an unknown number creates a WhatsApp lead."
            checked={v.create_leads_from_inbound}
            onChange={(create_leads_from_inbound) => set({ create_leads_from_inbound })}
          />
        </div>
        {v.create_leads_from_inbound && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Pipeline for new leads</Label>
              <SimpleSelect
                value={v.default_pipeline_id}
                onChange={(id) => set({ default_pipeline_id: id, default_stage_id: null })}
                emptyLabel="Default pipeline"
                options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Stage</Label>
              <SimpleSelect
                value={v.default_stage_id}
                onChange={(id) => set({ default_stage_id: id })}
                emptyLabel="First stage"
                options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
          {account ? (
            <Button
              type="button"
              variant="outline"
              className="text-destructive"
              disabled={disconnect.isLoading}
              onClick={() => window.confirm("Disconnect this WhatsApp number? Conversations and templates are kept.") && disconnect.mutate()}
            >
              <Unplug className="size-4" /> Disconnect
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={save.isLoading}>
            {save.isLoading && <Loader2 className="size-4 animate-spin" />} {account ? "Save changes" : "Connect"}
          </Button>
        </div>
      </form>

      <div className="bg-card h-fit space-y-4 rounded-2xl border p-5 shadow-xs">
        <h3 className="font-semibold">Webhook</h3>
        <p className="text-muted-foreground text-sm">In your Meta app, open WhatsApp › Configuration and set:</p>
        <CopyField label="Callback URL" value={settings?.webhook_url ?? ""} />
        <div className="space-y-1 text-sm">
          <p className="font-medium">Verify token</p>
          <p className="text-muted-foreground text-xs">
            The value of <code className="bg-muted rounded px-1">WHATSAPP_WEBHOOK_VERIFY_TOKEN</code> on the server.
          </p>
        </div>
        <p className="text-muted-foreground text-sm">
          Subscribe to the <code className="bg-muted rounded px-1">messages</code> and{" "}
          <code className="bg-muted rounded px-1">message_template_status_update</code> fields.
        </p>
        <ul className="space-y-1.5 text-sm">
          <ServerCheck ok={settings?.verify_token_configured} label="Verify token set on server" />
          <ServerCheck ok={settings?.app_secret_configured} label="App secret set on server (signature check)" />
        </ul>
      </div>
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 p-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="text-muted-foreground block text-xs">{description}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function CopyField({ label, value }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-2">
        <Input readOnly value={value} className="font-mono text-xs" />
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label={`Copy ${label}`}
          onClick={() => navigator.clipboard?.writeText(value).then(() => toast.success("Copied."))}
        >
          <Copy className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function ServerCheck({ ok, label }) {
  return (
    <li className={cn("flex items-center gap-2", ok ? "text-emerald-700 dark:text-emerald-300" : "text-amber-600")}>
      <span className={cn("size-2 rounded-full", ok ? "bg-emerald-500" : "bg-amber-500")} />
      {label}
      {!ok && " — missing"}
    </li>
  );
}
