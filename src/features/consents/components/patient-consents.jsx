"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Copy, ExternalLink, FileSignature, Loader2, MessageCircle, Plus, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { errorMessage } from "@/hooks/use-leads-module";
import { cancelConsent, createConsent, getConsents, getConsentTemplates } from "@/services/consent-service";
import { getPatientSummary } from "@/services/print-service";

const when = (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const STATUS = {
  pending: { label: "Waiting for signature", className: "bg-amber-100 text-amber-900 hover:bg-amber-100" },
  signed: { label: "Signed", className: "bg-emerald-100 text-emerald-900 hover:bg-emerald-100" },
  cancelled: { label: "Cancelled", className: "bg-muted text-muted-foreground hover:bg-muted" },
};

export default function PatientConsents({ patientId }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: consents = [], isLoading } = useQuery({ queryKey: ["consents", patientId], queryFn: () => getConsents(patientId), select: (r) => r.data });
  const cancel = useMutation({
    mutationFn: cancelConsent,
    onSuccess: () => {
      queryClient.invalidateQueries(["consents", patientId]);
      toast.success("Consent cancelled.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}>
          <Plus /> New consent
        </Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : consents.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <FileSignature className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-2 font-medium">No consent forms yet</p>
          <p className="text-sm text-muted-foreground">Pick a form, then have the patient sign on a tablet or on their own phone.</p>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {consents.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-muted-foreground">
                  {c.status === "signed"
                    ? `Signed by ${c.signed_name}${c.signer_relation && c.signer_relation !== "Self" ? ` (${c.signer_relation.toLowerCase()})` : ""}, ${when(c.signed_at)}`
                    : `Created ${when(c.created_at)}${c.created_by_name ? ` by ${c.created_by_name}` : ""}`}
                </p>
              </div>
              <Badge className={STATUS[c.status].className}>{STATUS[c.status].label}</Badge>
              {c.status === "signed" ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/patients/${patientId}/consents/${c.id}`}>
                    <Printer /> View / print
                  </Link>
                </Button>
              ) : c.status === "pending" ? (
                <Button variant="ghost" size="sm" disabled={cancel.isLoading} onClick={() => cancel.mutate(c.id)}>
                  <X /> Cancel
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <NewConsentDialog open={open} onOpenChange={setOpen} patientId={patientId} />
    </div>
  );
}

function NewConsentDialog({ open, onOpenChange, patientId }) {
  const queryClient = useQueryClient();
  const { clinic } = useCurrentClinic();
  const [templateId, setTemplateId] = useState("");
  const [treatmentId, setTreatmentId] = useState("none");
  const [created, setCreated] = useState(null);
  const templates = useQuery({ queryKey: ["consent-templates"], queryFn: getConsentTemplates, select: (r) => r.data, enabled: open });
  const summary = useQuery({
    queryKey: ["patient-summary", patientId, clinic?.id],
    queryFn: () => getPatientSummary(patientId, clinic.id),
    enabled: open && !!clinic?.id,
    select: (r) => r.data,
  });
  const create = useMutation({
    mutationFn: () => createConsent({ patient_id: patientId, clinic_id: clinic.id, template_id: templateId, treatment_id: !treatmentId || treatmentId === "none" ? null : treatmentId }),
    onSuccess: (res) => {
      setCreated(res.data);
      queryClient.invalidateQueries(["consents", patientId]);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const close = (v) => {
    onOpenChange(v);
    if (!v) {
      setCreated(null);
      setTemplateId("");
      setTreatmentId("none");
    }
  };
  const template = templates.data?.find((t) => t.id === templateId);
  const phone = created?.patient_phone?.replace(/\D/g, "");
  const waPhone = phone?.length === 10 ? `91${phone}` : phone;
  const message = created ? `Hello, please read and sign your consent form "${created.title}" for ${clinic?.name}: ${created.url}` : "";

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{created ? "Ready to sign" : "New consent"}</DialogTitle>
          <DialogDescription>
            {created ? "Hand this device to the patient, or send them the link. The link works for 14 days." : "The patient's name, clinic, doctor and teeth are filled in for you."}
          </DialogDescription>
        </DialogHeader>
        {created ? (
          <div className="space-y-3">
            <Button asChild size="lg" className="w-full">
              <a href={created.url} target="_blank" rel="noreferrer">
                <ExternalLink /> Sign on this device
              </a>
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="outline" disabled={!waPhone}>
                <a href={`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
              <Button variant="outline" onClick={() => navigator.clipboard.writeText(created.url).then(() => toast.success("Link copied."))}>
                <Copy /> Copy link
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">This link is shown only now. If it's lost, cancel the consent and create a new one.</p>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
          >
            <div className="space-y-1">
              <Label>Form</Label>
              <SimpleSelect
                value={templateId}
                onChange={setTemplateId}
                placeholder={templates.isLoading ? "Loading…" : "Choose a consent form"}
                options={(templates.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>
            <div className="space-y-1">
              <Label>For treatment (optional)</Label>
              <SimpleSelect
                value={treatmentId}
                onChange={setTreatmentId}
                options={[
                  { value: "none", label: "Not linked to a treatment" },
                  ...(summary.data?.treatments ?? []).map((t) => ({ value: t.id, label: `${t.service}${t.teeth ? ` · teeth ${t.teeth}` : ""}` })),
                ]}
              />
            </div>
            {template ? <Textarea readOnly value={template.body} rows={7} className="text-xs text-muted-foreground" /> : null}
            <div className="flex items-center justify-between gap-2">
              <Link href="/settings/consent-forms" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
                Edit forms
              </Link>
              <Button type="submit" disabled={!templateId || create.isLoading || !clinic}>
                {create.isLoading && <Loader2 className="animate-spin" />}
                Create
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
