import PageContainer from "@/components/layout/page-container";
import LeadDetail from "@/features/leads/components/lead-detail";

export const metadata = { title: "Lead" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <LeadDetail id={params.id} />
    </PageContainer>
  );
}
