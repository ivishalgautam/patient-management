"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { AlertTriangle, Loader2, Pencil, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SimpleSelect } from "@/features/leads/components/shared";
import { errorMessage } from "@/hooks/use-leads-module";
import {
  addPatientRelation,
  getPatientProfile,
  removePatientRelation,
  searchPracticePatients,
  updatePatientProfile,
} from "@/services/patient-profile-service";

const COMMON_ALERTS = ["Diabetes", "High BP", "Heart condition", "Blood thinners", "Penicillin allergy", "Pregnant", "Asthma", "Epilepsy", "Thyroid", "Hepatitis"];
const SOURCES = ["Walk-in", "Friend or family", "Google", "Instagram", "Facebook", "Practo", "JustDial", "Doctor referral", "Existing patient", "Camp"];
const RELATIONS = [
  { value: "spouse", label: "Spouse" },
  { value: "parent", label: "Parent" },
  { value: "child", label: "Child" },
  { value: "sibling", label: "Sibling" },
  { value: "guardian", label: "Guardian" },
  { value: "ward", label: "Ward" },
  { value: "other", label: "Other" },
];
const relationLabel = (v) => RELATIONS.find((r) => r.value === v)?.label ?? v;

// Medical alerts, profile details and family on the patient page.
export default function PatientProfileCard({ patientId }) {
  const queryClient = useQueryClient();
  const key = ["patient-profile", patientId];
  const { data: profile } = useQuery({ queryKey: key, queryFn: () => getPatientProfile(patientId), select: (r) => r.data, enabled: !!patientId });
  const [editing, setEditing] = useState(false);
  const [linking, setLinking] = useState(false);
  const unlink = useMutation({
    mutationFn: (relationId) => removePatientRelation(patientId, relationId),
    onSuccess: (res) => queryClient.setQueryData(key, res),
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!profile) return null;
  const details = [
    ["Case no.", profile.case_number],
    ["Occupation", profile.occupation],
    ["Referred by", profile.referral_source],
    ["Address", [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(", ")],
    ["Aadhaar", profile.aadhaar ? `•••• •••• ${profile.aadhaar.slice(-4)}` : null],
    ["Registered", profile.registered_on ? new Date(`${profile.registered_on}T00:00:00`).toLocaleDateString("en-IN", { dateStyle: "medium" }) : null],
  ].filter(([, v]) => v);

  return (
    <div className="space-y-3">
      {profile.medical_alerts.length ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          <AlertTriangle className="size-4 text-destructive" />
          <span className="font-semibold text-destructive">Medical alert:</span>
          {profile.medical_alerts.map((a) => (
            <span key={a} className="rounded-full bg-destructive px-2 py-0.5 text-xs font-medium text-destructive-foreground">
              {a}
            </span>
          ))}
        </div>
      ) : null}

      <section className="bg-card rounded-2xl border p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-semibold">Profile</h2>
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => setEditing(true)}>
            <Pencil /> Edit profile
          </Button>
        </div>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="truncate" title={value}>{value}</dd>
            </div>
          ))}
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-muted-foreground text-xs">Family</dt>
            <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {profile.family.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-1 rounded-full border py-0.5 pr-1 pl-2.5 text-xs">
                  <Link href={`/patients/${f.patient_id}`} className="hover:underline">
                    {f.fullname}
                  </Link>
                  <span className="text-muted-foreground">· {relationLabel(f.relation)}</span>
                  <button type="button" aria-label={`Unlink ${f.fullname}`} className="hover:bg-muted rounded-full p-0.5" onClick={() => unlink.mutate(f.id)}>
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <Button size="sm" variant="ghost" className="h-6 rounded-full px-2 text-xs" onClick={() => setLinking(true)}>
                <Users className="size-3" /> Link family
              </Button>
            </dd>
          </div>
        </dl>
        {!details.length && (
          <p className="text-muted-foreground mt-3 text-sm">
            No case number, address or medical alerts yet.{" "}
            <button type="button" className="text-primary font-medium hover:underline" onClick={() => setEditing(true)}>
              Add details
            </button>
          </p>
        )}
      </section>

      {editing ? <ProfileDialog profile={profile} patientId={patientId} onClose={() => setEditing(false)} onSaved={(res) => queryClient.setQueryData(key, res)} /> : null}
      {linking ? <LinkDialog patientId={patientId} onClose={() => setLinking(false)} onSaved={(res) => queryClient.setQueryData(key, res)} /> : null}
    </div>
  );
}

function ProfileDialog({ profile, patientId, onClose, onSaved }) {
  const [form, setForm] = useState({
    case_number: profile.case_number ?? "",
    aadhaar: profile.aadhaar ?? "",
    occupation: profile.occupation ?? "",
    address: profile.address ?? "",
    city: profile.city ?? "",
    state: profile.state ?? "",
    pincode: profile.pincode ?? "",
    registered_on: profile.registered_on ?? "",
    referral_source: profile.referral_source ?? "",
  });
  const [alerts, setAlerts] = useState(profile.medical_alerts);
  const [alertText, setAlertText] = useState("");
  const save = useMutation({
    mutationFn: () => updatePatientProfile(patientId, { ...form, registered_on: form.registered_on || null, medical_alerts: alerts }),
    onSuccess: (res) => {
      onSaved(res);
      toast.success("Profile saved.");
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggle = (a) => setAlerts((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  const addAlert = () => {
    const a = alertText.trim();
    if (a && !alerts.includes(a)) setAlerts((cur) => [...cur, a]);
    setAlertText("");
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
          className="space-y-5"
        >
          <fieldset className="space-y-2">
            <Label>Medical alerts</Label>
            <div className="flex flex-wrap gap-1.5">
              {[...new Set([...COMMON_ALERTS, ...alerts])].map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggle(a)}
                  aria-pressed={alerts.includes(a)}
                  className={`rounded-full border px-3 py-1 text-xs ${alerts.includes(a) ? "border-destructive bg-destructive text-destructive-foreground" : "hover:bg-muted"}`}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={alertText}
                onChange={(e) => setAlertText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAlert();
                  }
                }}
                placeholder="Another alert, e.g. Latex allergy"
                className="h-8"
              />
              <Button type="button" size="sm" variant="outline" onClick={addAlert}>
                <Plus /> Add
              </Button>
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Case no.">
              <Input value={form.case_number} onChange={set("case_number")} />
            </Field>
            <Field label="Registered on">
              <Input type="date" value={form.registered_on} onChange={set("registered_on")} />
            </Field>
            <Field label="Referred by">
              <Input value={form.referral_source} onChange={set("referral_source")} list="referral-sources" />
              <datalist id="referral-sources">
                {SOURCES.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </Field>
            <Field label="Occupation">
              <Input value={form.occupation} onChange={set("occupation")} />
            </Field>
            <Field label="Aadhaar no.">
              <Input value={form.aadhaar} onChange={set("aadhaar")} inputMode="numeric" placeholder="12 digits" />
            </Field>
            <div />
            <Field label="Address" className="sm:col-span-3">
              <Textarea value={form.address} onChange={set("address")} rows={2} />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={set("city")} />
            </Field>
            <Field label="State">
              <Input value={form.state} onChange={set("state")} />
            </Field>
            <Field label="PIN code">
              <Input value={form.pincode} onChange={set("pincode")} inputMode="numeric" />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isLoading}>
              {save.isLoading && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LinkDialog({ patientId, onClose, onSaved }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [picked, setPicked] = useState(null);
  const [relation, setRelation] = useState("spouse");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const results = useQuery({
    queryKey: ["patient-search", debounced],
    queryFn: () => searchPracticePatients(debounced),
    enabled: debounced.length >= 2,
    select: (r) => (r.data ?? []).filter((p) => p.id !== patientId),
  });
  const save = useMutation({
    mutationFn: () => addPatientRelation(patientId, { related_patient_id: picked.id, relation }),
    onSuccess: (res) => {
      onSaved(res);
      toast.success("Family member linked.");
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Link a family member</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {picked ? (
            <div className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <span className="font-medium">{picked.fullname}</span>
              <Button size="sm" variant="ghost" onClick={() => setPicked(null)}>
                Change
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, mobile or case no." autoFocus />
              <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border empty:hidden">
                {(results.data ?? []).map((p) => (
                  <li key={p.id}>
                    <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-muted" onClick={() => setPicked(p)}>
                      <span className="font-medium">{p.fullname}</span>
                      <span className="text-muted-foreground"> · {[p.mobile_number, p.case_number].filter(Boolean).join(" · ")}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {debounced.length >= 2 && results.data && !results.data.length ? <p className="text-sm text-muted-foreground">No patient found.</p> : null}
            </div>
          )}
          <Field label="They are this patient's">
            <SimpleSelect value={relation} onChange={(v) => setRelation(v ?? "spouse")} options={RELATIONS} />
          </Field>
        </div>
        <DialogFooter>
          <Button onClick={() => save.mutate()} disabled={!picked || save.isLoading}>
            {save.isLoading && <Loader2 className="animate-spin" />}
            Link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, className, children }) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
