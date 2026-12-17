"use client";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPublicConsent, signPublicConsent } from "@/services/consent-service";
import SignaturePad from "./signature-pad";

const errorText = (e) => e?.message ?? e?.errors?.[0]?.message ?? "Something went wrong. Please try again.";
const RELATIONS = ["Self", "Parent", "Guardian", "Spouse", "Child"];

// Patient-facing: read the consent, type your name and sign. Works on the
// clinic's tablet or on the patient's own phone; no login.
export default function ConsentSign({ token }) {
  const [consent, setConsent] = useState(null);
  const [error, setError] = useState(null);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Self");
  const [hasInk, setHasInk] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState(null);
  const pad = useRef(null);

  useEffect(() => {
    getPublicConsent(token)
      .then((res) => {
        setConsent(res.data);
        setName(res.data.patient_name ?? "");
      })
      .catch((e) => setError(errorText(e)));
  }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setFormError(null);
    try {
      const res = await signPublicConsent(token, { signed_name: name.trim(), signer_relation: relation, signature: pad.current.toDataURL() });
      setConsent(res.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSending(false);
    }
  };

  if (error) return <Shell><p className="py-8 text-center text-muted-foreground">{error}</p></Shell>;
  if (!consent) return <Shell><Loader2 className="mx-auto my-8 animate-spin text-muted-foreground" /></Shell>;

  return (
    <Shell>
      <p className="text-sm font-medium text-muted-foreground">{consent.clinic_name}</p>
      <h1 className="mt-1 text-2xl font-bold">{consent.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Consent form for {consent.patient_name}</p>

      {consent.status === "signed" ? (
        <div className="mt-5 flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          <CheckCircle2 className="size-6 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">Signed, thank you.</p>
            <p className="text-sm">
              Signed by {consent.signed_name}
              {consent.signer_relation && consent.signer_relation !== "Self" ? ` (${consent.signer_relation.toLowerCase()})` : ""} on{" "}
              {new Date(consent.signed_at).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}. You can hand the device back to the clinic.
            </p>
          </div>
        </div>
      ) : consent.status === "expired" ? (
        <div className="mt-5 flex gap-3 rounded-lg border p-4">
          <XCircle className="size-6 shrink-0 text-muted-foreground" />
          <p className="text-sm">This link has expired. Ask the clinic for a new one.</p>
        </div>
      ) : null}

      <div className="mt-6 whitespace-pre-line rounded-lg border bg-muted/30 p-4 text-[15px] leading-relaxed">{consent.body}</div>

      {consent.status === "signed" && consent.signature ? (
        <img src={consent.signature} alt={`Signature of ${consent.signed_name}`} className="mt-4 h-24 rounded border bg-white object-contain p-1" />
      ) : null}

      {consent.status === "pending" ? (
        <form className="mt-8 space-y-4 border-t pt-6" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="space-y-1">
              <Label htmlFor="signer">Full name of the person signing</Label>
              <Input id="signer" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-11 text-base" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="relation">Signing as</Label>
              <select id="relation" value={relation} onChange={(e) => setRelation(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-base">
                {RELATIONS.map((r) => (
                  <option key={r} value={r}>
                    {r === "Self" ? "The patient" : `${r} of the patient`}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Signature</Label>
            <SignaturePad ref={pad} onChange={setHasInk} />
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-5" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            I have read and understood this form, my questions have been answered, and I give my consent.
          </label>
          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={sending || !agreed || !hasInk || name.trim().length < 2}>
            {sending && <Loader2 className="animate-spin" />}
            Sign consent
          </Button>
        </form>
      ) : null}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-muted/50 p-4 sm:p-8">
      <div className="w-full max-w-2xl rounded-xl bg-card p-6 shadow-sm sm:p-8">{children}</div>
    </main>
  );
}
