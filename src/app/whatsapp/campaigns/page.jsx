import PageContainer from "@/components/layout/page-container";
import WhatsappCampaignList from "@/features/whatsapp/components/whatsapp-campaign-list";

export const metadata = { title: "WhatsApp campaigns" };

export default function Page() {
  return (
    <PageContainer plain>
      <WhatsappCampaignList />
    </PageContainer>
  );
}
