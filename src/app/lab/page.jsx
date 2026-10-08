import PageContainer from "@/components/layout/page-container";
import LabPage from "@/features/lab/components/lab-page";

export const metadata = { title: "Lab work" };

export default function Page() {
  return (
    <PageContainer plain>
      <LabPage />
    </PageContainer>
  );
}
