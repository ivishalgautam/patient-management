"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Check, Copy, Loader2, Mail, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/hooks/use-leads-module";
import { rupee } from "@/lib/intl";
import { cancelPlanApproval, createPlanApproval, emailPlanApproval, getPlanApprovals } from "@/services/plan-approval-service";

const STATUS = {
  pending: { label: "Waiting", variant: "outline" },
  approved: { label: "Approved", variant: "default" },
  declined: { label: "Declined", variant: "destructive" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};

// Pick open plan items, get a link, send it by WhatsApp or email.
export default function ApprovalDialog({ open, onOpenChange, patientId, clinic }) {
  const queryClient = useQueryClient();
  const key = ["plan-approvals", patientId, clinic?.id];
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => getPlanApprovals(patientId, clinic.id),
    enabled: open && !!clinic?.id && !!patientId,
    select: (r) => r.data,
  });
  const [picked, setPicked] = useState([]);
  const [message, setMessage] = useState("");
  const [link, setLink] = useState(null);
  const [email, setEmail] = useState("");

  const pending = (data?.items ?? []).filter((i) => !i.approved_at);
  useEffect(() => {
    if (open && data) setPicked(pending.map((i) => i.id));
    if (!open) setLink(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data]);

  const create = useMutation({
    mutationFn: () => createPlanApproval({ patient_id: patientId, clinic_id: clinic.id, plan_ids: picked, message: message.trim() || null }),
    onSuccess: (res) => {
      setLink(res.data);
      setEmail(res.data.patient.email ?? "");
      queryClient.invalidateQueries(key);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const mail = useMutation({
    mutationFn: () => emailPlanApproval({ patient_id: patientId, email, url: link.url, text: link.text }),
    onSuccess: () => toast.success(`Emailed to ${email}.`),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const cancel = useMutation({
    mutationFn: cancelPlanApproval,
    onSuccess: () => queryClient.invalidateQueries(key),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const selected = pending.filter((i) => picked.includes(i.id));
  const total = selected.reduce((s, i) => s + i.total_cost, 0);
  const discount = selected.reduce((s, i) => s + i.discount, 0);
  const waPhone = link?.patient.phone?.replace(/\D/g, "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Send plan for approval</DialogTitle>
          <DialogDescription>The patient opens the link, checks the items and approves by typing their name.</DialogDescription>
        </DialogHeader>

        {!clinic ? (
          <p className="text-sm text-muted-foreground">Pick a clinic in the header first.</p>
        ) : isLoading ? (
          <Loader2 className="mx-auto animate-spin" />
        ) : link ? (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-3 text-sm">{link.text}</div>
            <div className="flex flex-wrap gap-2">
              <Button asChild disabled={!waPhone}>
                <a href={`https://wa.me/${waPhone}?text=${encodeURIComponent(link.text)}`} target="_blank" rel="noreferrer">
                  <MessageCircle /> Send on WhatsApp
                </a>
              </Button>
              <Button
                variant="outline"
                onClick={() => navigator.clipboard.writeText(link.url).then(() => toast.success("Link copied."))}
              >
                <Copy /> Copy link
              </Button>
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-1">
                <Label className="text-xs">Or email it</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="patient@example.com" />
              </div>
              <Button variant="outline" onClick={() => mail.mutate()} disabled={!email || mail.isLoading}>
                {mail.isLoading ? <Loader2 className="animate-spin" /> : <Mail />}
                Email
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.length ? (
              <ul className="max-h-60 divide-y overflow-y-auto rounded-lg border">
                {pending.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <Checkbox
                      checked={picked.includes(i.id)}
                      onCheckedChange={(on) => setPicked((p) => (on ? [...p, i.id] : p.filter((x) => x !== i.id)))}
                      aria-label={i.service_name}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{i.service_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(i.affected_tooths ?? []).length ? `Teeth ${i.affected_tooths.map((t) => t.tooth).join(", ")}` : "No teeth marked"}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p>{rupee.format(i.total_cost)}</p>
                      {i.discount ? <p className="text-xs text-muted-foreground">{rupee.format(i.discount)} off</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Every plan item at {clinic.name} is already approved, or there are none yet.</p>
            )}
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Note for the patient (optional)" rows={2} />
            <div className="flex items-center justify-between">
              <p className="text-sm">
                Total <span className="font-semibold tabular-nums">{rupee.format(total)}</span>
                {discount ? <span className="text-muted-foreground"> after {rupee.format(discount)} discount</span> : null}
              </p>
              <Button onClick={() => create.mutate()} disabled={!selected.length || create.isLoading}>
                {create.isLoading ? <Loader2 className="animate-spin" /> : <Send />}
                Create link
              </Button>
            </div>
          </div>
        )}

        {data?.requests?.length ? (
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Earlier requests</p>
            <ul className="space-y-1.5 text-sm">
              {data.requests.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center gap-2">
                  <Badge variant={STATUS[r.status].variant}>
                    {r.status === "approved" ? <Check className="size-3" /> : null}
                    {STATUS[r.status].label}
                  </Badge>
                  <span className="tabular-nums">{rupee.format(r.total)}</span>
                  <span className="flex-1 truncate text-muted-foreground">
                    {r.status === "approved"
                      ? `by ${r.signed_name}, ${new Date(r.responded_at).toLocaleDateString("en-IN")}`
                      : r.status === "declined"
                        ? r.decline_reason || "No reason given"
                        : `sent ${new Date(r.created_at).toLocaleDateString("en-IN")}`}
                  </span>
                  {r.status === "pending" ? (
                    <Button size="sm" variant="ghost" onClick={() => cancel.mutate(r.id)} disabled={cancel.isLoading}>
                      Cancel
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
