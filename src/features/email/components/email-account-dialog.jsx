"use client";
import { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCreateEmailAccount, useUpdateEmailAccount } from "@/hooks/use-email";

const blank = {
  provider: "gmail",
  email_address: "",
  password: "",
  display_name: "",
  smtp_host: "smtp.gmail.com",
  smtp_port: 465,
  smtp_secure: true,
  imap_host: "imap.gmail.com",
  imap_port: 993,
  imap_secure: true,
  auth_user: "",
  sync_inbound: true,
};

const fromAccount = (a) => ({
  provider: a.provider ?? "other",
  email_address: a.email_address,
  password: "",
  display_name: a.display_name ?? "",
  smtp_host: a.smtp_host,
  smtp_port: a.smtp_port,
  smtp_secure: a.smtp_secure,
  imap_host: a.imap_host ?? "",
  imap_port: a.imap_port ?? 993,
  imap_secure: a.imap_secure ?? true,
  auth_user: a.auth_user ?? "",
  sync_inbound: a.sync_inbound,
});

// Connect or edit one mailbox. Picking a provider fills the servers; the
// server checks the login before saving.
export default function EmailAccountDialog({ open, onOpenChange, account, providers }) {
  const [v, setV] = useState(blank);
  const [advanced, setAdvanced] = useState(false);
  const create = useCreateEmailAccount({ onSuccess: () => onOpenChange(false) });
  const update = useUpdateEmailAccount({ onSuccess: () => onOpenChange(false) });
  const busy = create.isLoading || update.isLoading;
  const provider = providers.find((p) => p.key === v.provider);
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));

  useEffect(() => {
    if (!open) return;
    setV(account ? fromAccount(account) : blank);
    setAdvanced(account ? account.provider === "other" : false);
  }, [open, account]);

  const pickProvider = (key) => {
    const p = providers.find((x) => x.key === key);
    if (!p) return;
    set({ provider: key, smtp_host: p.smtp_host, smtp_port: p.smtp_port, smtp_secure: p.smtp_secure, imap_host: p.imap_host, imap_port: p.imap_port });
    if (key === "other") setAdvanced(true);
  };

  const submit = (e) => {
    e.preventDefault();
    const body = {
      provider: v.provider,
      email_address: v.email_address.trim(),
      display_name: v.display_name.trim() || null,
      smtp_host: v.smtp_host.trim(),
      smtp_port: Number(v.smtp_port),
      smtp_secure: v.smtp_secure,
      imap_host: v.sync_inbound && v.imap_host.trim() ? v.imap_host.trim() : null,
      imap_port: v.sync_inbound && v.imap_host.trim() ? Number(v.imap_port) : null,
      imap_secure: v.imap_secure,
      auth_user: v.auth_user.trim() || null,
      sync_inbound: v.sync_inbound && !!v.imap_host.trim(),
      ...(v.password ? { password: v.password } : {}),
    };
    if (account) update.mutate({ id: account.id, ...body });
    else create.mutate(body);
  };

  const valid = v.email_address.trim() && v.smtp_host.trim() && Number(v.smtp_port) > 0 && (account || v.password);
  const appPassword = ["gmail", "zoho", "yahoo"].includes(v.provider);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{account ? "Edit email account" : "Connect an email account"}</DialogTitle>
          <DialogDescription>The login is checked with the mail server before it&apos;s saved.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Email provider</Label>
            <SimpleSelect value={v.provider} onChange={(key) => pickProvider(key ?? "other")} options={providers.map((p) => ({ value: p.key, label: p.label }))} />
            {provider?.note && <p className="text-muted-foreground text-xs">{provider.note}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ea-email">Email address</Label>
              <Input
                id="ea-email"
                type="email"
                autoComplete="off"
                value={v.email_address}
                onChange={(e) => set({ email_address: e.target.value })}
                placeholder="clinic@gmail.com"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ea-pass">{appPassword ? "App password" : "Password"}</Label>
              <Input
                id="ea-pass"
                type="password"
                autoComplete="new-password"
                value={v.password}
                onChange={(e) => set({ password: e.target.value })}
                placeholder={account?.has_password ? "Saved, leave blank to keep it" : ""}
                required={!account}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ea-name">Sender name</Label>
              <Input id="ea-name" value={v.display_name} onChange={(e) => set({ display_name: e.target.value })} placeholder="e.g. Smile Dental Clinic" maxLength={120} />
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-xl border p-3">
            <span>
              <span className="block text-sm font-medium">Receive incoming mail</span>
              <span className="text-muted-foreground block text-xs">Checks the inbox (IMAP) every few minutes so replies appear in the Email inbox.</span>
            </span>
            <Switch checked={v.sync_inbound} onCheckedChange={(sync_inbound) => set({ sync_inbound })} />
          </label>

          <button type="button" className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm" onClick={() => setAdvanced((a) => !a)}>
            <ChevronDown className={`size-4 transition-transform ${advanced ? "rotate-180" : ""}`} /> Server settings
          </button>
          {advanced && (
            <div className="bg-muted/30 space-y-3 rounded-xl border p-3">
              <ServerRow
                label="SMTP (sending)"
                host={v.smtp_host}
                port={v.smtp_port}
                secure={v.smtp_secure}
                onChange={(p) => set({ smtp_host: p.host ?? v.smtp_host, smtp_port: p.port ?? v.smtp_port, smtp_secure: p.secure ?? v.smtp_secure })}
                required
              />
              {v.sync_inbound && (
                <ServerRow
                  label="IMAP (receiving)"
                  host={v.imap_host}
                  port={v.imap_port}
                  secure={v.imap_secure}
                  onChange={(p) => set({ imap_host: p.host ?? v.imap_host, imap_port: p.port ?? v.imap_port, imap_secure: p.secure ?? v.imap_secure })}
                />
              )}
              <div className="space-y-1.5">
                <Label htmlFor="ea-user">Login name (if not the email address)</Label>
                <Input id="ea-user" value={v.auth_user} onChange={(e) => set({ auth_user: e.target.value })} placeholder="Same as the email address" />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || busy}>
              {busy && <Loader2 className="size-4 animate-spin" />} {account ? "Check & save" : "Check & connect"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ServerRow({ label, host, port, secure, onChange, required }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_100px_auto]">
      <div className="space-y-1.5">
        <Label>{label}</Label>
        <Input value={host} onChange={(e) => onChange({ host: e.target.value })} placeholder="mail.example.com" required={required} />
      </div>
      <div className="space-y-1.5">
        <Label>Port</Label>
        <Input type="number" min={1} max={65535} value={port} onChange={(e) => onChange({ port: e.target.value })} required={required} />
      </div>
      <label className="flex items-end gap-2 pb-2 text-sm">
        <Switch checked={secure} onCheckedChange={(s) => onChange({ secure: s })} /> SSL
      </label>
    </div>
  );
}
