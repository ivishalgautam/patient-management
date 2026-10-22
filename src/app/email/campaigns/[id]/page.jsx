import PageContainer from "@/components/layout/page-container";
import EmailCampaignDetail from "@/features/email/components/email-campaign-detail";

export const metadata = { title: "Email campaign" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <EmailCampaignDetail id={params.id} />
    </PageContainer>
  );
}
