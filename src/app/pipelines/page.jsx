import PageContainer from "@/components/layout/page-container";
import PipelineList from "@/features/pipelines/components/pipeline-list";

export const metadata = { title: "Pipelines" };

export default function Page() {
  return (
    <PageContainer plain>
      <PipelineList />
    </PageContainer>
  );
}
