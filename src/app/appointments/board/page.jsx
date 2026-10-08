import PageContainer from "@/components/layout/page-container";
import ChairBoard from "@/features/schedule/components/chair-board";

export const metadata = { title: "Chair board" };

export default function Page() {
  return (
    <PageContainer plain>
      <ChairBoard />
    </PageContainer>
  );
}
