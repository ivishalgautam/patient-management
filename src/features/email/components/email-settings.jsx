"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, Loader2, Mail, Pause, Play, Plus, Star, Trash2, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  useDeleteEmailAccount,
  useEmailAccounts,
  useEmailSettings,
  useSaveEmailSettings,
  useSetDefaultEmailAccount,
  useTestEmailAccount,
  useUpdateEmailAccount,
} from "@/hooks/use-email";
import { formatDateTime } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";
import EmailAccountDialog from "./email-account-dialog";

const STATUS = {
  connected: { label: "Connected", icon: Check, className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  error: { label: "Problem", icon: AlertTriangle, className: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  paused: { label: "Paused", icon: Pause, className: "bg-muted text-muted-foreground" },
};

export function AccountStatus({ status }) {
  const s = STATUS[status] ?? STATUS.paused;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", s.className)}>
      <s.icon className="size-3" /> {s.label}
    </span>
  );
}

// Email setup: the mailboxes the practice sends from (SMTP) and reads
// (IMAP), plus the module switch, sender name and signature.
export default function EmailSettings() {
  const { data: settingsData, isLoading } = useEmailSettings();
  const { data: accounts = [] } = useEmailAccounts();
  const [editing, setEditing] = useState(null); // null | "new" | account
  const providers = settingsData?.providers ?? [];

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading…</p>;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <section className="bg-card space-y-4 rounded-2xl border p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">Email accounts</h3>
            <p className="text-muted-foreground text-sm">Mailboxes the practice sends from. With incoming mail on, replies show up in the Email inbox.</p>
          </div>
          <Button onClick={() => setEditing("new")}>
            <Plus className="size-4" /> Connect account
          </Button>
        </div>

        {!accounts.length ? (
          <div className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
            <Mail className="mx-auto mb-2 size-8 opacity-40" />
            No email account yet, so emails aren&apos;t sent. Connect Gmail, Outlook, Zoho or any SMTP mailbox.
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {accounts.map((a) => (
              <AccountRow key={a.id} account={a} onEdit={() => setEditing(a)} />
            ))}
          </ul>
        )}
      </section>

      <ModuleSettings settings={settingsData?.settings} />

      <EmailAccountDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        account={editing === "new" ? null : editing}
        providers={providers}
      />
    </div>
  );
}

function AccountRow({ account: a, onEdit }) {
  const test = useTestEmailAccount();
  const setDefault = useSetDefaultEmailAccount();
  const update = useUpdateEmailAccount();
  const remove = useDeleteEmailAccount();
  const paused = a.status === "paused";

  return (
    <li className="space-y-2 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button type="button" onClick={onEdit} className="min-w-0 text-left">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            <span className="truncate">{a.email_address}</span>
            {a.is_default && (
              <span className="border-primary/30 bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs">
                <Star className="size-3" /> Default
              </span>
            )}
            <AccountStatus status={a.status} />
          </p>
          <p className="text-muted-foreground text-xs">
            {a.display_name ? `${a.display_name} · ` : ""}
            {a.smtp_host}:{a.smtp_port}
            {a.imap_host && a.sync_inbound ? ` · incoming from ${a.imap_host}` : " · sending only"}
            {a.last_synced_at ? ` · checked ${formatDateTime(a.last_synced_at)}` : ""}
          </p>
        </button>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" disabled={test.isLoading} onClick={() => test.mutate(a.id)}>
            {test.isLoading ? <Loader2 className="size-3.5 animate-spin" /> : <Wifi className="size-3.5" />} Test
          </Button>
          {!a.is_default && (
            <Button size="sm" variant="outline" disabled={setDefault.isLoading || paused} onClick={() => setDefault.mutate(a.id)}>
              <Star className="size-3.5" /> Make default
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={update.isLoading} onClick={() => update.mutate({ id: a.id, paused: !paused })}>
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />} {paused ? "Resume" : "Pause"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-destructive"
            aria-label="Remove account"
            disabled={remove.isLoading}
            onClick={() => window.confirm(`Remove ${a.email_address}? Its emails stay in the mailbox.`) && remove.mutate(a.id)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
      {a.last_error && <p className="text-xs text-amber-700 dark:text-amber-300">Last problem: {a.last_error}</p>}
    </li>
  );
}

function ModuleSettings({ settings }) {
  const save = useSaveEmailSettings();
  const [v, setV] = useState({ is_enabled: true, default_from_name: "", signature: "" });

  useEffect(() => {
    if (settings)
      setV({ is_enabled: settings.is_enabled, default_from_name: settings.default_from_name ?? "", signature: settings.signature ?? "" });
  }, [settings]);

  const submit = (e) => {
    e.preventDefault();
    save.mutate({
      is_enabled: v.is_enabled,
      default_from_name: v.default_from_name.trim() || null,
      default_account_id: settings?.default_account_id ?? null,
      signature: v.signature.trim() || null,
    });
  };

  return (
    <form onSubmit={submit} className="bg-card h-fit space-y-4 rounded-2xl border p-5 shadow-xs">
      <h3 className="font-semibold">Email settings</h3>
      <label className="flex items-center justify-between gap-4 rounded-xl border p-3">
        <span>
          <span className="block text-sm font-medium">Email is on</span>
          <span className="text-muted-foreground block text-xs">Switch off to stop all emails: inbox, campaigns, automation and patient messages.</span>
        </span>
        <Switch checked={v.is_enabled} onCheckedChange={(is_enabled) => setV((c) => ({ ...c, is_enabled }))} />
      </label>
      <div className="space-y-1.5">
        <Label htmlFor="es-name">Sender name</Label>
        <Input
          id="es-name"
          value={v.default_from_name}
          onChange={(e) => setV((c) => ({ ...c, default_from_name: e.target.value }))}
          placeholder="e.g. Smile Dental Clinic"
          maxLength={120}
        />
        <p className="text-muted-foreground text-xs">Used when an account has no name of its own.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="es-sig">Signature</Label>
        <Textarea
          id="es-sig"
          rows={4}
          value={v.signature}
          onChange={(e) => setV((c) => ({ ...c, signature: e.target.value }))}
          placeholder={"Dr. Dipti's Dental Care\n+91 98xxx xxxxx"}
          maxLength={2000}
        />
        <p className="text-muted-foreground text-xs">Added under emails and replies you write. Templates don&apos;t get it.</p>
      </div>
      <Button type="submit" className="w-full" disabled={save.isLoading}>
        {save.isLoading && <Loader2 className="size-4 animate-spin" />} Save settings
      </Button>
    </form>
  );
}
