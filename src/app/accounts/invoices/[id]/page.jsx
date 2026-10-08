import PageContainer from "@/components/layout/page-container";
import InvoiceView from "@/features/accounts/components/invoice-view";

export const metadata = { title: "Invoice" };

export default function Page({ params }) {
  return (
    <PageContainer plain>
      <InvoiceView id={params.id} />
    </PageContainer>
  );
}
