import { Suspense } from "react";
import PageContainer from "@/components/layout/page-container";
import IntegrationsPage from "@/features/integrations/components/integrations-page";

export const metadata = { title: "Lead integrations" };

export default function Page() {
  return (
    <PageContainer plain>
      <Suspense>
        <IntegrationsPage />
      </Suspense>
    </PageContainer>
  );
}
