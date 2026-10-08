import PageContainer from "@/components/layout/page-container";
import PatientMessagesPage from "@/features/patient-messages/components/patient-messages-page";

export const metadata = { title: "Patient messages" };

export default function Page() {
  return (
    <PageContainer plain>
      <PatientMessagesPage />
    </PageContainer>
  );
}
