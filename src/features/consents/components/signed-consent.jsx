"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { getConsent } from "@/services/consent-service";
import PrintSheet, { usePrintSettings } from "@/features/print/components/print-sheet";

// A signed consent on the clinic's letterhead, for the file or the patient.
export default function SignedConsent({ consentId }) {
  const router = useRouter();
  const { data: c } = useQuery({ queryKey: ["consent", consentId], queryFn: () => getConsent(consentId), select: (r) => r.data });
  const { clinic } = useCurrentClinic();
  const settings = usePrintSettings(c?.clinic_id ?? clinic?.id);
  if (!c || !settings.data) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between print:hidden">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft /> Back
        </Button>
        <Button onClick={() => window.print()} disabled={c.status !== "signed"}>
          <Printer /> Print
        </Button>
      </div>
      <PrintSheet settings={settings.data} title={c.title} signed={false}>
        <div className="whitespace-pre-line leading-relaxed">{c.body}</div>
        {c.status === "signed" ? (
          <div className="mt-10 grid grid-cols-2 gap-8 break-inside-avoid">
            <div>
              {c.signature ? <img src={c.signature} alt="" className="h-16 object-contain" /> : null}
              <div className="border-t border-neutral-400 pt-1">
                <p className="font-semibold">{c.signed_name}</p>
                <p className="text-xs text-neutral-600">
                  {c.signer_relation && c.signer_relation !== "Self" ? `${c.signer_relation} of the patient · ` : "Patient · "}
                  {new Date(c.signed_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
            </div>
            <div className="self-end">
              {settings.data.signature_path ? (
                <img src={`${process.env.NEXT_PUBLIC_IMAGE_DOMAIN}/${settings.data.signature_path}`} alt="" className="h-16 object-contain" />
              ) : null}
              <div className="border-t border-neutral-400 pt-1">
                <p className="font-semibold">{settings.data.doctor_name}</p>
                <p className="text-xs text-neutral-600">Treating dentist</p>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-8 text-neutral-500">Not signed yet.</p>
        )}
        <p className="mt-8 text-[10px] text-neutral-400">Signed electronically. Record id {c.id}.</p>
      </PrintSheet>
    </div>
  );
}
