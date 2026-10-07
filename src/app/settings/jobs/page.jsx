import PageContainer from "@/components/layout/page-container";
import FailedJobs from "@/features/jobs/components/failed-jobs";

export const metadata = { title: "Failed jobs" };

export default function Page() {
  return (
    <PageContainer plain>
      <FailedJobs />
    </PageContainer>
  );
}
