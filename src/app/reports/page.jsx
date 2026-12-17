import { Suspense } from "react";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import ReportsPage from "@/features/reports/components/reports-page";

export const metadata = { title: "Reports" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Reports" description="Collection, dues, doctors, new patients and more. Download any of them as Excel." />
      <Suspense>
        <ReportsPage />
      </Suspense>
    </PageContainer>
  );
}
