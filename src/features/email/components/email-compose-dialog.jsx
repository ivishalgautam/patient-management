"use client";
import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NONE, SimpleSelect } from "@/features/leads/components/shared";
import { useEmailAccounts, useEmailTemplateMeta, useEmailTemplates, useSendEmail } from "@/hooks/use-email";

export const splitAddresses = (s = "") =>
  s
    .split(/[,;\s]+/)
    .map((a) => a.trim())
    .filter(Boolean);

// New email: free text (with {{variables}}) or a template filled for the
// recipient. `to`, `leadId` and `patientId` preset it from a lead or patient.
export default function EmailComposeDialog({ open, onOpenChange, to = "", leadId, patientId, onSent }) {
  const [v, setV] = useState({ account_id: null, to: "", cc: "", subject: "", body_text: "", template_id: null });
  const [showCc, setShowCc] = useState(false);
  const { data: accounts = [] } = useEmailAccounts({ enabled: open });
  const { data: templates = [] } = useEmailTemplates({ active: "true" });
  const { data: meta } = useEmailTemplateMeta();
  const send = useSendEmail({
    onSuccess: (res) => {
      onOpenChange(false);
      onSent?.(res?.data);
    },
  });
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const usable = accounts.filter((a) => a.status !== "paused");

  useEffect(() => {
    if (open) setV({ account_id: null, to, cc: "", subject: "", body_text: "", template_id: null });
  }, [open, to]);

  const submit = (e) => {
    e.preventDefault();
    send.mutate({
      ...(v.account_id ? { account_id: v.account_id } : {}),
      to: splitAddresses(v.to),
      cc: splitAddresses(v.cc),
      ...(v.subject.trim() ? { subject: v.subject.trim() } : {}),
      ...(v.template_id ? { template_id: v.template_id } : { body_text: v.body_text }),
      ...(leadId ? { lead_id: leadId } : {}),
      ...(patientId ? { patient_id: patientId } : {}),
    });
  };
  const insert = (key) => set({ body_text: `${v.body_text}{{${key}}}` });
  const valid = splitAddresses(v.to).length && (v.template_id || (v.subject.trim() && v.body_text.trim()));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New email</DialogTitle>
          <DialogDescription>Sent from your connected mailbox. Replies come back to the Email inbox.</DialogDescription>
        </DialogHeader>
        {!usable.length ? (
          <p className="text-muted-foreground text-sm">Connect an email account in Email setup first.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {usable.length > 1 && (
              <div className="space-y-1.5">
                <Label>From</Label>
                <SimpleSelect
                  value={v.account_id}
                  onChange={(account_id) => set({ account_id })}
                  emptyValue={NONE}
                  emptyLabel="Default account"
                  options={usable.map((a) => ({ value: a.id, label: a.display_name ? `${a.display_name} <${a.email_address}>` : a.email_address }))}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="ec-to">To</Label>
                {!showCc && (
                  <button type="button" className="text-muted-foreground hover:text-foreground text-xs" onClick={() => setShowCc(true)}>
                    Add Cc
                  </button>
                )}
              </div>
              <Input id="ec-to" value={v.to} onChange={(e) => set({ to: e.target.value })} placeholder="name@example.com, another@example.com" required />
            </div>
            {showCc && (
              <div className="space-y-1.5">
                <Label htmlFor="ec-cc">Cc</Label>
                <Input id="ec-cc" value={v.cc} onChange={(e) => set({ cc: e.target.value })} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Template</Label>
              <SimpleSelect
                value={v.template_id}
                onChange={(template_id) => set({ template_id })}
                emptyValue={NONE}
                emptyLabel="No template, write a message"
                options={templates.map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ec-subject">Subject</Label>
              <Input
                id="ec-subject"
                value={v.subject}
                onChange={(e) => set({ subject: e.target.value })}
                placeholder={v.template_id ? "Leave empty to use the template's subject" : ""}
                maxLength={255}
                required={!v.template_id}
              />
            </div>
            {!v.template_id && (
              <div className="space-y-1.5">
                <Label htmlFor="ec-body">Message</Label>
                <Textarea id="ec-body" rows={9} value={v.body_text} onChange={(e) => set({ body_text: e.target.value })} required />
                <div className="flex flex-wrap gap-1">
                  {(meta?.variables ?? []).map((x) => (
                    <button
                      key={x.key}
                      type="button"
                      onClick={() => insert(x.key)}
                      className="text-muted-foreground hover:text-foreground rounded-full border px-2 py-0.5 font-mono text-[11px]"
                    >
                      {`{{${x.key}}}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 border-t pt-3">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!valid || send.isLoading}>
                {send.isLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
