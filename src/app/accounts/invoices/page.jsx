import PageContainer from "@/components/layout/page-container";
import InvoicesPage from "@/features/accounts/components/invoices-page";

export const metadata = { title: "Invoices" };

export default function Page() {
  return (
    <PageContainer plain>
      <InvoicesPage />
    </PageContainer>
  );
}
