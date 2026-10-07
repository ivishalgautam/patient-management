import PageContainer from "@/components/layout/page-container";
import LeadImportDetail from "@/features/lead-imports/components/lead-import-detail";

export const metadata = { title: "Lead import" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <LeadImportDetail id={params.id} />
    </PageContainer>
  );
}
