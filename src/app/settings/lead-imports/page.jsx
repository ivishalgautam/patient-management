import PageContainer from "@/components/layout/page-container";
import LeadImportsPage from "@/features/lead-imports/components/lead-imports-page";

export const metadata = { title: "Import leads" };

export default function Page() {
  return (
    <PageContainer plain>
      <LeadImportsPage />
    </PageContainer>
  );
}
