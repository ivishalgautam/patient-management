import PageContainer from "@/components/layout/page-container";
import EmailCampaignList from "@/features/email/components/email-campaign-list";

export const metadata = { title: "Email campaigns" };

export default function Page() {
  return (
    <PageContainer plain>
      <EmailCampaignList />
    </PageContainer>
  );
}
