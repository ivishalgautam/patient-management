import PageContainer from "@/components/layout/page-container";
import FormBuilder from "@/features/forms/components/form-builder";

export const metadata = { title: "Lead form" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <FormBuilder id={params.id} />
    </PageContainer>
  );
}
