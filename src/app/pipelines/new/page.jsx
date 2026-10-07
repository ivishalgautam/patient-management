import PageContainer from "@/components/layout/page-container";
import PipelineForm from "@/features/pipelines/components/pipeline-form";

export const metadata = { title: "New pipeline" };

export default function Page() {
  return (
    <PageContainer plain>
      <PipelineForm />
    </PageContainer>
  );
}
