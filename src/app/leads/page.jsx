import { Suspense } from "react";
import PageContainer from "@/components/layout/page-container";
import LeadsPage from "@/features/leads/components/leads-page";

export const metadata = { title: "Leads" };

export default function Page() {
  return (
    <PageContainer>
      <Suspense>
        <LeadsPage />
      </Suspense>
    </PageContainer>
  );
}
