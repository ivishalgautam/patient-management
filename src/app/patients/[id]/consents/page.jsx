import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import PatientConsents from "@/features/consents/components/patient-consents";

export const metadata = { title: "Consent forms" };

export default function Page({ params }) {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Consent forms" description="Signed on a tablet in the clinic or on the patient's phone." />
      <PatientConsents patientId={params.id} />
    </PageContainer>
  );
}
