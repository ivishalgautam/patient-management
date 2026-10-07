import PageContainer from "@/components/layout/page-container";
import PracticeAddons from "@/features/integrations/components/practice-addons";

export const metadata = { title: "Add-ons" };

export default function Page() {
  return (
    <PageContainer plain>
      <PracticeAddons />
    </PageContainer>
  );
}
