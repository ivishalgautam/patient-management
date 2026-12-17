"use client";
import { useQuery } from "@tanstack/react-query";
import { getPrintSettings } from "@/services/print-service";

const fileUrl = (path) => (path ? `${process.env.NEXT_PUBLIC_IMAGE_DOMAIN}/${path}` : null);

export const usePrintSettings = (clinicId) =>
  useQuery({ queryKey: ["print-settings", clinicId], queryFn: () => getPrintSettings(clinicId), enabled: !!clinicId, select: (r) => r.data, staleTime: 5 * 60_000 });

// A printable page with the clinic's letterhead and signature. On pre-printed
// paper the header and footer are left blank (just the margins).
export default function PrintSheet({ settings, title, children, signed = true }) {
  const s = settings;
  if (!s) return null;
  const accent = s.accent_color || "#0f766e";
  return (
    <article
      className="print-sheet mx-auto w-full max-w-[210mm] rounded-2xl border bg-white p-8 text-[13px] text-neutral-900 shadow-xs print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
      style={{ "--accent": accent }}
    >
      <style>{`@media print { @page { size: ${s.paper}; margin: ${s.preprinted ? `${s.top_margin_mm}mm 12mm ${s.bottom_margin_mm}mm` : "12mm"}; } }`}</style>
      {s.preprinted ? (
        <div className="print:hidden" style={{ height: `${s.top_margin_mm}mm` }} aria-hidden>
          <p className="pt-2 text-center text-xs text-neutral-400">Space left for your pre-printed letterhead</p>
        </div>
      ) : (
        <Letterhead settings={s} />
      )}

      {title ? (
        <h1 className="mb-4 mt-5 text-center text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
          {title}
        </h1>
      ) : null}

      <div>{children}</div>

      {signed ? (
        <div className="mt-12 flex justify-end break-inside-avoid">
          <div className="min-w-48 text-center">
            {s.signature_path ? <img src={fileUrl(s.signature_path)} alt="" className="mx-auto mb-1 h-14 object-contain" /> : <div className="h-14" />}
            <div className="border-t border-neutral-400 pt-1 font-semibold">{s.doctor_name}</div>
            {s.qualification ? <div className="text-xs text-neutral-600">{s.qualification}</div> : null}
            {s.registration_no ? <div className="text-xs text-neutral-600">Reg. no. {s.registration_no}</div> : null}
          </div>
        </div>
      ) : null}

      {!s.preprinted && s.footer_text ? (
        <footer className="mt-8 border-t pt-2 text-center text-[11px] text-neutral-500" style={{ borderColor: accent }}>
          {s.footer_text}
        </footer>
      ) : null}
    </article>
  );
}

export function Letterhead({ settings: s }) {
  const accent = s.accent_color || "#0f766e";
  const contact = [s.phone, s.email, s.website].filter(Boolean).join("  ·  ");
  return (
    <header className="flex items-start gap-4 border-b-2 pb-3" style={{ borderColor: accent }}>
      {s.logo_path ? <img src={fileUrl(s.logo_path)} alt="" className="h-16 w-16 shrink-0 object-contain" /> : null}
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold leading-tight" style={{ color: accent }}>
          {s.clinic_name}
        </p>
        {s.tagline ? <p className="text-xs text-neutral-600">{s.tagline}</p> : null}
        <p className="mt-1 text-xs text-neutral-700">{s.clinic_address}</p>
        {contact ? <p className="text-xs text-neutral-700">{contact}</p> : null}
      </div>
      <div className="text-right text-xs text-neutral-700">
        <p className="text-sm font-semibold text-neutral-900">{s.doctor_name}</p>
        {s.qualification ? <p>{s.qualification}</p> : null}
        {s.registration_no ? <p>Reg. no. {s.registration_no}</p> : null}
        {s.gstin ? <p>GSTIN {s.gstin}</p> : null}
      </div>
    </header>
  );
}
