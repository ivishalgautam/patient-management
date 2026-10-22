import PageContainer from "@/components/layout/page-container";
import EmailTemplateEditor from "@/features/email/components/email-template-editor";

export const metadata = { title: "New email template" };

export default function Page() {
  return (
    <PageContainer plain>
      <EmailTemplateEditor />
    </PageContainer>
  );
}
