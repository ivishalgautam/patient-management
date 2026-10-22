import PageContainer from "@/components/layout/page-container";
import EmailAutomation from "@/features/email/components/email-automation";

export const metadata = { title: "Email automation" };

export default function Page() {
  return (
    <PageContainer plain>
      <EmailAutomation />
    </PageContainer>
  );
}
