import PageContainer from "@/components/layout/page-container";
import WhatsappCampaignDetail from "@/features/whatsapp/components/whatsapp-campaign-detail";

export const metadata = { title: "Campaign" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <WhatsappCampaignDetail id={params.id} />
    </PageContainer>
  );
}
