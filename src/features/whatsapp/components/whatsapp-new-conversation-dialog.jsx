"use client";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLeads } from "@/hooks/use-leads-module";
import { useStartWhatsappConversation, useWhatsappTemplates } from "@/hooks/use-whatsapp";
import { SimpleSelect } from "@/features/leads/components/shared";
import EntityAvatar from "@/features/leads/components/design-system/entity-avatar";
import { needsVariables } from "@/lib/whatsapp-template";
import { cn } from "@/lib/utils";
import TemplateVariableDialog from "./template-variable-dialog";
import WhatsappPhonePreview from "./whatsapp-phone-preview";

// "Send WhatsApp message": pick a lead (or type a number) and an approved
// template to open a new conversation (BW Task's new conversation form).
export default function WhatsappNewConversationDialog({ open, onOpenChange, onStarted, initialLead = null }) {
  const [search, setSearch] = useState("");
  const [lead, setLead] = useState(initialLead);
  const [phone, setPhone] = useState("");
  const [templateId, setTemplateId] = useState(null);
  const [variablesOpen, setVariablesOpen] = useState(false);
  const { data: templates = [] } = useWhatsappTemplates({ status: "APPROVED" });
  const { data: leadsRes } = useLeads({ q: search || undefined, limit: 8 }, { enabled: open && !initialLead });
  const start = useStartWhatsappConversation({
    onSuccess: (res) => {
      setVariablesOpen(false);
      onOpenChange(false);
      onStarted?.(res.data.conversation);
    },
  });
  const template = templates.find((t) => t.id === templateId);

  useEffect(() => {
    if (!open) return;
    setLead(initialLead);
    setPhone("");
    setTemplateId(null);
    setSearch("");
  }, [open, initialLead]);

  const target = lead ? { lead_id: lead.id } : phone.trim() ? { phone: phone.trim() } : null;
  const submit = (variables = {}) => start.mutate({ ...target, template_id: templateId, variables });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Send WhatsApp message</DialogTitle>
          <DialogDescription>Pick a lead and an approved template to start a new conversation.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-[1fr_250px]">
          <div className="space-y-4">
            {!initialLead && (
              <div className="space-y-1.5">
                <Label htmlFor="wa-lead-search">Lead</Label>
                <Input id="wa-lead-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or phone" />
                <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border p-1">
                  {(leadsRes?.data ?? [])
                    .filter((l) => l.phone)
                    .map((l) => (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setLead(l);
                            setPhone("");
                          }}
                          className={cn(
                            "hover:bg-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm",
                            lead?.id === l.id && "bg-primary/10",
                          )}
                        >
                          <EntityAvatar name={l.full_name} size="sm" />
                          <span className="min-w-0 flex-1 truncate">{l.full_name}</span>
                          <span className="text-muted-foreground font-mono text-xs">{l.phone}</span>
                        </button>
                      </li>
                    ))}
                </ul>
                <p className="text-muted-foreground text-xs">…or send to a number that isn&apos;t a lead yet:</p>
                <Input
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setLead(null);
                  }}
                  placeholder="+91 98xxx xxxxx"
                  aria-label="Phone number"
                />
              </div>
            )}
            {lead && (
              <p className="bg-muted/60 flex items-center gap-2 rounded-xl px-3 py-2 text-sm">
                <EntityAvatar name={lead.full_name} size="sm" /> {lead.full_name}
                <span className="text-muted-foreground ml-auto font-mono text-xs">{lead.phone}</span>
              </p>
            )}
            <div className="space-y-1.5">
              <Label>Template</Label>
              <SimpleSelect
                value={templateId}
                onChange={setTemplateId}
                emptyLabel="Choose an approved template"
                options={templates.map((t) => ({ value: t.id, label: `${t.name} (${t.category.toLowerCase()})` }))}
              />
            </div>
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-center text-xs font-medium">Preview</p>
            <WhatsappPhonePreview components={template?.components ?? []} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!target || !templateId || start.isLoading}
            onClick={() => (needsVariables(template) ? setVariablesOpen(true) : submit({}))}
          >
            {start.isLoading && <Loader2 className="size-4 animate-spin" />} Send
          </Button>
        </DialogFooter>
        <TemplateVariableDialog
          template={template}
          open={variablesOpen}
          onOpenChange={setVariablesOpen}
          onSubmit={submit}
          pending={start.isLoading}
          defaults={{ firstBody: lead?.full_name ?? "" }}
        />
      </DialogContent>
    </Dialog>
  );
}
