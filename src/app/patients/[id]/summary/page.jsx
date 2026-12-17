import PageContainer from "@/components/layout/page-container";
import PatientSummary from "@/features/print/components/patient-summary";

export const metadata = { title: "Patient summary" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <PatientSummary patientId={params.id} />
    </PageContainer>
  );
}
