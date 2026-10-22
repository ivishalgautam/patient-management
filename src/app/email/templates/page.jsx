import PageContainer from "@/components/layout/page-container";
import EmailTemplateList from "@/features/email/components/email-template-list";

export const metadata = { title: "Email templates" };

export default function Page() {
  return (
    <PageContainer plain>
      <EmailTemplateList />
    </PageContainer>
  );
}
