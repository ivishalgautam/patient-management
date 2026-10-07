import PageContainer from "@/components/layout/page-container";
import FormBuilder from "@/features/forms/components/form-builder";

export const metadata = { title: "New lead form" };

export default function Page() {
  return (
    <PageContainer plain>
      <FormBuilder />
    </PageContainer>
  );
}
