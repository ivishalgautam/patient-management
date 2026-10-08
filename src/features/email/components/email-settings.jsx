"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, Loader2, Mail, Send, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useEmailSettings, useRemoveEmailSettings, useSaveEmailSettings, useSendTestEmail } from "@/hooks/use-email-settings";
import { cn } from "@/lib/utils";

const blank = { preset: "gmail", host: "smtp.gmail.com", port: 465, secure: true, username: "", password: "", from_email: "", from_name: "", reply_to: "", is_active: true };

// Connect the mailbox patient emails (recalls, birthdays, bulk messages)
// are sent from. Saving checks the login with the mail server first.
export default function EmailSettings() {
  const { data, isLoading } = useEmailSettings();
  const save = useSaveEmailSettings();
  const remove = useRemoveEmailSettings();
  const test = useSendTestEmail();
  const [v, setV] = useState(blank);
  const [testTo, setTestTo] = useState("");
  const settings = data?.settings;
  const presets = data?.presets ?? [];
  const preset = presets.find((p) => p.key === v.preset);
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));

  useEffect(() => {
    if (!data) return;
    if (!settings) return setV(blank);
    const match = data.presets.find((p) => p.key !== "other" && p.host === settings.host && p.port === settings.port);
    setV({
      preset: match?.key ?? "other",
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      username: settings.username,
      password: "",
      from_email: settings.from_email ?? "",
      from_name: settings.from_name ?? "",
      reply_to: settings.reply_to ?? "",
      is_active: settings.is_active,
    });
  }, [data, settings]);

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading…</p>;

  const pickPreset = (key) => {
    const p = presets.find((x) => x.key === key);
    set({ preset: key, ...(p && key !== "other" ? { host: p.host, port: p.port, secure: p.secure } : {}) });
  };
  const submit = (e) => {
    e.preventDefault();
    save.mutate({
      host: v.host.trim(),
      port: Number(v.port),
      secure: v.secure,
      username: v.username.trim(),
      ...(v.password ? { password: v.password } : {}),
      from_email: v.from_email.trim() || null,
      from_name: v.from_name.trim() || null,
      reply_to: v.reply_to.trim() || null,
      is_active: v.is_active,
    });
  };
  const valid = v.host.trim() && Number(v.port) > 0 && v.username.trim() && (v.password || settings?.has_password);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <form onSubmit={submit} className="bg-card space-y-5 rounded-2xl border p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">Email account</h3>
            <p className="text-muted-foreground text-sm">The mailbox recall reminders, birthday wishes and bulk emails are sent from.</p>
          </div>
          {settings && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                settings.last_error
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : settings.is_active
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {settings.last_error ? <AlertTriangle className="size-3" /> : settings.is_active ? <Check className="size-3" /> : null}
              {settings.last_error ? "Last test failed" : settings.is_active ? "Connected" : "Paused"}
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>Email provider</Label>
          <SimpleSelect value={v.preset} onChange={(key) => pickPreset(key ?? "other")} options={presets.map((p) => ({ value: p.key, label: p.label }))} />
          {preset?.note && <p className="text-muted-foreground text-xs">{preset.note}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="em-user">Email address (login)</Label>
            <Input id="em-user" type="email" autoComplete="off" value={v.username} onChange={(e) => set({ username: e.target.value })} placeholder="clinic@gmail.com" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="em-pass">{v.preset === "gmail" || v.preset === "zoho" ? "App password" : "Password"}</Label>
            <Input
              id="em-pass"
              type="password"
              autoComplete="new-password"
              value={v.password}
              onChange={(e) => set({ password: e.target.value })}
              placeholder={settings?.has_password ? "Saved — leave blank to keep it" : ""}
              required={!settings?.has_password}
            />
          </div>
        </div>

        {v.preset === "other" && (
          <div className="grid gap-4 sm:grid-cols-[1fr_120px_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="em-host">SMTP server</Label>
              <Input id="em-host" value={v.host} onChange={(e) => set({ host: e.target.value })} placeholder="smtp.example.com" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="em-port">Port</Label>
              <Input id="em-port" type="number" min={1} max={65535} value={v.port} onChange={(e) => set({ port: e.target.value, secure: Number(e.target.value) === 465 })} required />
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <Switch checked={v.secure} onCheckedChange={(secure) => set({ secure })} /> SSL
            </label>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="em-name">Sender name</Label>
            <Input id="em-name" value={v.from_name} onChange={(e) => set({ from_name: e.target.value })} placeholder="e.g. Smile Dental Clinic" maxLength={120} />
            <p className="text-muted-foreground text-xs">What patients see as the sender. Defaults to the practice name.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="em-reply">Replies go to (optional)</Label>
            <Input id="em-reply" type="email" value={v.reply_to} onChange={(e) => set({ reply_to: e.target.value })} placeholder="frontdesk@clinic.com" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="em-from">Send as a different address (optional)</Label>
            <Input id="em-from" type="email" value={v.from_email} onChange={(e) => set({ from_email: e.target.value })} placeholder="Same as the login" />
            <p className="text-muted-foreground text-xs">Only if your provider lets this login send as that address; otherwise emails may bounce.</p>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-xl border p-3">
          <span>
            <span className="block text-sm font-medium">Send emails from this account</span>
            <span className="text-muted-foreground block text-xs">Pause to stop patient emails without removing the setup.</span>
          </span>
          <Switch checked={v.is_active} onCheckedChange={(is_active) => set({ is_active })} />
        </label>

        <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
          {settings ? (
            <Button
              type="button"
              variant="outline"
              className="text-destructive"
              disabled={remove.isLoading}
              onClick={() => window.confirm("Remove this email account? Patient emails will stop unless the server has its own email settings.") && remove.mutate()}
            >
              <Unplug className="size-4" /> Remove
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={!valid || save.isLoading}>
            {save.isLoading && <Loader2 className="size-4 animate-spin" />} {settings ? "Check & save" : "Check & connect"}
          </Button>
        </div>
      </form>

      <div className="space-y-5">
        <section className="bg-card space-y-3 rounded-2xl border p-5 shadow-xs">
          <h3 className="flex items-center gap-2 font-semibold">
            <Send className="size-4" /> Send a test email
          </h3>
          {settings || data?.server_fallback ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                test.mutate(testTo.trim());
              }}
            >
              <Input type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="your@email.com" required />
              <Button type="submit" variant="outline" className="w-full" disabled={!testTo.trim() || test.isLoading}>
                {test.isLoading && <Loader2 className="size-4 animate-spin" />} Send test
              </Button>
            </form>
          ) : (
            <p className="text-muted-foreground text-sm">Connect an email account first.</p>
          )}
          {settings?.last_error && <p className="text-xs text-amber-700 dark:text-amber-300">Last problem: {settings.last_error}</p>}
          {settings?.last_tested_at && !settings.last_error && (
            <p className="text-muted-foreground text-xs">Last checked {new Date(settings.last_tested_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
          )}
        </section>

        <section className="bg-card space-y-2 rounded-2xl border p-5 text-sm shadow-xs">
          <h3 className="flex items-center gap-2 font-semibold">
            <Mail className="size-4" /> How it&apos;s used
          </h3>
          <p className="text-muted-foreground">
            Patient emails are written in <span className="text-foreground">Patient messages</span> (recall, birthday and bulk). This page only sets the account they go out from.
          </p>
          {!settings && data?.server_fallback && (
            <p className="text-muted-foreground">
              Until you connect your own account, emails go out from the server&apos;s address <span className="text-foreground font-mono">{data.server_fallback.from_email}</span>.
            </p>
          )}
          {!settings && !data?.server_fallback && <p className="text-amber-700 dark:text-amber-300">No email account yet, so patient emails aren&apos;t sent.</p>}
          <p className="text-muted-foreground">Gmail allows about 500 emails a day; use a business mailbox for larger bulk messages.</p>
        </section>
      </div>
    </div>
  );
}
