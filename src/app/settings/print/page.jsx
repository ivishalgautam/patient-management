import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import PrintSettingsPage from "@/features/print/components/print-settings-page";

export const metadata = { title: "Print settings" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Print settings" description="Letterhead, logo and signature for everything you print." />
      <PrintSettingsPage />
    </PageContainer>
  );
}
