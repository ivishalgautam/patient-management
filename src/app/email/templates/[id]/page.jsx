import PageContainer from "@/components/layout/page-container";
import EmailTemplateEditor from "@/features/email/components/email-template-editor";

export const metadata = { title: "Email template" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <EmailTemplateEditor id={params.id} />
    </PageContainer>
  );
}
