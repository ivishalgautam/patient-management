import PageContainer from "@/components/layout/page-container";
import PipelineForm from "@/features/pipelines/components/pipeline-form";

export const metadata = { title: "Edit pipeline" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <PipelineForm id={params.id} />
    </PageContainer>
  );
}
