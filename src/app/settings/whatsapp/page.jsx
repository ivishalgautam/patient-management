import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import WhatsappSettings from "@/features/whatsapp/components/whatsapp-settings";

export const metadata = { title: "WhatsApp settings" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="WhatsApp" description="Connect your WhatsApp Business number through Meta's Cloud API." />
      <WhatsappSettings />
    </PageContainer>
  );
}
