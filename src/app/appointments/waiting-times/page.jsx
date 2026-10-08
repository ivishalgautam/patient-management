import PageContainer from "@/components/layout/page-container";
import WaitingReport from "@/features/schedule/components/waiting-report";

export const metadata = { title: "Waiting times" };

export default function Page() {
  return (
    <PageContainer plain>
      <WaitingReport />
    </PageContainer>
  );
}
