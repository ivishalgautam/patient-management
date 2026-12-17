import PageContainer from "@/components/layout/page-container";
import SignedConsent from "@/features/consents/components/signed-consent";

export const metadata = { title: "Consent" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <SignedConsent consentId={params.consentId} />
    </PageContainer>
  );
}
