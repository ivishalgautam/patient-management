"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Phone, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getPublicPlan, respondPublicPlan } from "@/services/plan-approval-service";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const errorText = (e) => e?.message ?? e?.errors?.[0]?.message ?? "Something went wrong. Please try again.";

// Patient-facing: review the plan, approve by typing your name, or decline.
export default function PlanApproval({ token }) {
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);
  const [name, setName] = useState("");
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    getPublicPlan(token)
      .then((res) => setPlan(res.data))
      .catch((e) => setError(errorText(e)));
  }, [token]);

  const respond = async (body) => {
    setSending(true);
    setFormError(null);
    try {
      setPlan((await respondPublicPlan(token, body)).data);
    } catch (e) {
      setFormError(errorText(e));
    } finally {
      setSending(false);
    }
  };

  if (error) return <Shell><p className="py-8 text-center text-muted-foreground">{error}</p></Shell>;
  if (!plan) return <Shell><Loader2 className="mx-auto my-8 animate-spin text-muted-foreground" /></Shell>;

  const gross = plan.total + plan.discount;

  return (
    <Shell>
      <p className="text-sm font-medium text-muted-foreground">{plan.clinic_name}</p>
      <h1 className="mt-1 text-2xl font-bold">
        {plan.patient_first_name ? `${plan.patient_first_name}, your treatment plan` : "Your treatment plan"}
      </h1>
      {plan.message ? <p className="mt-3 whitespace-pre-line text-sm">{plan.message}</p> : null}

      <ul className="mt-6 divide-y rounded-lg border">
        {plan.items.map((item, i) => (
          <li key={i} className="flex gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{item.service_name}</p>
              {item.teeth.length ? <p className="text-sm text-muted-foreground">Teeth {item.teeth.join(", ")}</p> : null}
              {item.notes.map((n) => (
                <p key={n} className="text-sm text-muted-foreground">
                  {n}
                </p>
              ))}
            </div>
            <div className="text-right tabular-nums">
              {item.discount ? <p className="text-xs text-muted-foreground line-through">{inr(item.total_cost + item.discount)}</p> : null}
              <p className="font-medium">{inr(item.total_cost)}</p>
            </div>
          </li>
        ))}
      </ul>

      <dl className="mt-4 space-y-1 text-sm">
        {plan.discount ? (
          <>
            <Row label="Price" value={inr(gross)} />
            <Row label="Discount" value={`− ${inr(plan.discount)}`} />
          </>
        ) : null}
        <Row label="Total" value={inr(plan.total)} strong />
      </dl>

      <div className="mt-8 border-t pt-6">
        {plan.status === "approved" ? (
          <Outcome icon={<CheckCircle2 className="size-6 text-emerald-600" />} title="Thank you, you approved this plan.">
            Signed as {plan.signed_name} on {new Date(plan.responded_at).toLocaleDateString("en-IN", { dateStyle: "long" })}. The clinic will contact you to book your visits.
          </Outcome>
        ) : plan.status === "declined" ? (
          <Outcome icon={<XCircle className="size-6 text-muted-foreground" />} title="You declined this plan.">
            The clinic has been told. Call them if you'd like to talk it through.
          </Outcome>
        ) : plan.status === "expired" ? (
          <Outcome icon={<XCircle className="size-6 text-muted-foreground" />} title="This link has expired.">
            Ask the clinic to send a new one.
          </Outcome>
        ) : declining ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              respond({ decision: "decline", reason: reason.trim() || undefined });
            }}
          >
            <Label htmlFor="reason">Tell the clinic why (optional)</Label>
            <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
            <div className="flex gap-2">
              <Button type="submit" variant="destructive" disabled={sending}>
                {sending && <Loader2 className="animate-spin" />}
                Decline plan
              </Button>
              <Button type="button" variant="ghost" onClick={() => setDeclining(false)}>
                Back
              </Button>
            </div>
          </form>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              respond({ decision: "approve", signed_name: name.trim() });
            }}
          >
            <Label htmlFor="signed-name">Type your full name to approve</Label>
            <Input id="signed-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-11 text-base" />
            <p className="text-xs text-muted-foreground">
              By approving you agree to this treatment and its cost of {inr(plan.total)}. Payment is due as treatment goes ahead.
            </p>
            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg" disabled={sending || name.trim().length < 2}>
                {sending && <Loader2 className="animate-spin" />}
                Approve plan
              </Button>
              <Button type="button" size="lg" variant="ghost" onClick={() => setDeclining(true)}>
                Decline
              </Button>
            </div>
          </form>
        )}
      </div>

      {plan.clinic_phone ? (
        <a href={`tel:${plan.clinic_phone}`} className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <Phone className="size-4" /> Questions? Call {plan.clinic_phone}
        </a>
      ) : null}
    </Shell>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className={`flex justify-between ${strong ? "text-base font-semibold" : "text-muted-foreground"}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Outcome({ icon, title, children }) {
  return (
    <div className="flex gap-3">
      {icon}
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

function Shell({ children }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-muted/50 p-4 sm:p-8">
      <div className="w-full max-w-xl rounded-xl bg-card p-6 shadow-sm sm:p-8">{children}</div>
    </main>
  );
}
