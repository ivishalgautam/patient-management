import PageContainer from "@/components/layout/page-container";
import WhatsappTemplateList from "@/features/whatsapp/components/whatsapp-template-list";

export const metadata = { title: "WhatsApp templates" };

export default function Page() {
  return (
    <PageContainer plain>
      <WhatsappTemplateList />
    </PageContainer>
  );
}
