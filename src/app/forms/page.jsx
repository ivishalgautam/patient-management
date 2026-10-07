import PageContainer from "@/components/layout/page-container";
import FormsList from "@/features/forms/components/forms-list";

export const metadata = { title: "Lead forms" };

export default function Page() {
  return (
    <PageContainer plain>
      <FormsList />
    </PageContainer>
  );
}
