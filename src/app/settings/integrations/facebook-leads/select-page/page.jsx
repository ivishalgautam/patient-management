import { Suspense } from "react";
import PageContainer from "@/components/layout/page-container";
import FacebookSelectPage from "@/features/integrations/components/facebook-select-page";

export const metadata = { title: "Connect Facebook" };

export default function Page() {
  return (
    <PageContainer plain>
      <Suspense>
        <FacebookSelectPage />
      </Suspense>
    </PageContainer>
  );
}
