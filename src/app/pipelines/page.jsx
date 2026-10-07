import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import PipelinesSettings from "@/features/pipelines/components/pipelines-settings";

export const metadata = { title: "Pipelines" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Pipelines" description="Stages leads move through, from enquiry to treatment." />
      <PipelinesSettings />
    </PageContainer>
  );
}
