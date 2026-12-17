import PageContainer from "@/components/layout/page-container";
import PrescriptionPrint from "@/features/print/components/prescription-print";

export const metadata = { title: "Print prescription" };

export default function Page({ params, searchParams }) {
  return (
    <PageContainer plain>
      <PrescriptionPrint patientId={params.id} prescriptionId={searchParams.rx} />
    </PageContainer>
  );
}
