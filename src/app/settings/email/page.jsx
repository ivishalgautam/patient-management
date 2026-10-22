import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import EmailSettings from "@/features/email/components/email-settings";

export const metadata = { title: "Email settings" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Email" description="The mailboxes your practice sends and receives email with." />
      <EmailSettings />
    </PageContainer>
  );
}
