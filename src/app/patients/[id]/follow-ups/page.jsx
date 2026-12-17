import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import PatientFollowUps from "@/features/follow-ups/components/patient-follow-ups";

export const metadata = { title: "Follow-ups" };

export default function Page({ params }) {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Follow-ups" description="Calls and recalls to make for this patient." />
      <PatientFollowUps patientId={params.id} />
    </PageContainer>
  );
}
