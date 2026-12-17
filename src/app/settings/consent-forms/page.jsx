import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import ConsentTemplatesPage from "@/features/consents/components/consent-templates-page";

export const metadata = { title: "Consent forms" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Consent forms" description="The forms patients sign before treatment." />
      <ConsentTemplatesPage />
    </PageContainer>
  );
}
