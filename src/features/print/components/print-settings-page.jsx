"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { errorMessage } from "@/hooks/use-leads-module";
import { savePrintSettings, uploadImage } from "@/services/print-service";
import PrintSheet, { usePrintSettings } from "./print-sheet";

const TEXT_FIELDS = [
  ["doctor_name", "Doctor's name", "Dr. Dipti Sharma"],
  ["qualification", "Qualifications", "BDS, MDS (Orthodontics)"],
  ["registration_no", "Registration no.", "DCI / state council number"],
  ["tagline", "Tagline", "Family & cosmetic dentistry"],
  ["phone", "Phone", ""],
  ["email", "Email", ""],
  ["website", "Website", ""],
  ["gstin", "GSTIN", "15 letters and digits"],
];

export default function PrintSettingsPage() {
  const { clinic } = useCurrentClinic();
  const queryClient = useQueryClient();
  const { data } = usePrintSettings(clinic?.id);
  const [form, setForm] = useState(null);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const save = useMutation({
    mutationFn: () => savePrintSettings({ ...form, top_margin_mm: Number(form.top_margin_mm) || 0, bottom_margin_mm: Number(form.bottom_margin_mm) || 0 }),
    onSuccess: (res) => {
      queryClient.setQueryData(["print-settings", clinic.id], res);
      toast.success("Print settings saved.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!clinic) return <p className="text-sm text-muted-foreground">Pick a clinic in the header.</p>;
  if (!form) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <form
        className="space-y-5 rounded-xl border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <ImageField label="Logo" path={form.logo_path} onChange={(p) => set("logo_path", p)} />
          <ImageField label="Signature" path={form.signature_path} onChange={(p) => set("signature_path", p)} hint="Sign on white paper and photograph it" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {TEXT_FIELDS.map(([key, label, placeholder]) => (
            <div key={key} className={`space-y-1 ${["doctor_name", "qualification", "tagline"].includes(key) ? "col-span-2" : ""}`}>
              <Label className="text-xs">{label}</Label>
              <Input value={form[key] ?? ""} onChange={(e) => set(key, e.target.value)} placeholder={placeholder} />
            </div>
          ))}
          <div className="col-span-2 space-y-1">
            <Label className="text-xs">Footer</Label>
            <Input value={form.footer_text ?? ""} onChange={(e) => set("footer_text", e.target.value)} placeholder="e.g. Timings: Mon–Sat 10am–8pm · Emergency: 98xxxxxxxx" />
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <Label className="text-xs">Colour</Label>
            <input type="color" value={form.accent_color} onChange={(e) => set("accent_color", e.target.value)} className="h-9 w-14 cursor-pointer rounded border bg-transparent" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Paper</Label>
            <div className="flex rounded-md border p-0.5">
              {["A4", "A5"].map((p) => (
                <button key={p} type="button" onClick={() => set("paper", p)} className={`rounded px-3 py-1 text-sm ${form.paper === p ? "bg-primary text-primary-foreground" : ""}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-3 rounded-lg border p-3">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium">Pre-printed letterhead paper</span>
              <span className="block text-xs text-muted-foreground">Leave the top and bottom blank instead of printing the header.</span>
            </span>
            <Switch checked={form.preprinted} onCheckedChange={(v) => set("preprinted", v)} />
          </label>
          {form.preprinted ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Top space (mm)</Label>
                <Input type="number" min={0} max={120} value={form.top_margin_mm} onChange={(e) => set("top_margin_mm", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Bottom space (mm)</Label>
                <Input type="number" min={0} max={80} value={form.bottom_margin_mm} onChange={(e) => set("bottom_margin_mm", e.target.value)} />
              </div>
            </div>
          ) : null}
        </div>
        <Button type="submit" disabled={save.isLoading} className="w-full">
          {save.isLoading && <Loader2 className="animate-spin" />}
          Save
        </Button>
        <p className="text-xs text-muted-foreground">Used on prescriptions, patient summaries and invoices printed from {clinic.name}.</p>
      </form>

      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">Preview</p>
        <div className="print:hidden">
          <PrintSheet settings={form} title="Prescription">
            <p className="text-neutral-500">
              <span className="font-semibold text-neutral-900">Patient:</span> Asha Patel, 34 F · Case no. 891 · {new Date().toLocaleDateString("en-IN")}
            </p>
            <p className="mt-4 text-2xl font-serif italic" style={{ color: form.accent_color }}>
              Rx
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Amoxicillin 500 mg · 1-1-1 · 5 days · after food</li>
              <li>Ibuprofen 400 mg · SOS · 3 days</li>
            </ol>
          </PrintSheet>
        </div>
      </div>
    </div>
  );
}

function ImageField({ label, path, onChange, hint }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose a PNG or JPG image.");
    setBusy(true);
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed bg-muted/30">
        {path ? (
          <img src={`${process.env.NEXT_PUBLIC_IMAGE_DOMAIN}/${path}`} alt={label} className="max-h-20 max-w-full object-contain" />
        ) : (
          <button type="button" onClick={() => ref.current?.click()} className="flex flex-col items-center gap-1 text-xs text-muted-foreground" disabled={busy}>
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            Upload
          </button>
        )}
      </div>
      {path ? (
        <div className="flex gap-1">
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => ref.current?.click()}>
            Change
          </Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onChange(null)}>
            <Trash2 className="size-3" /> Remove
          </Button>
        </div>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
