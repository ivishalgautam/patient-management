import PageContainer from "@/components/layout/page-container";
import IntegrationDetail from "@/features/integrations/components/integration-detail";

export const metadata = { title: "Integration" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <IntegrationDetail id={params.id} />
    </PageContainer>
  );
}
