import PageContainer from "@/components/layout/page-container";
import CashBookPage from "@/features/accounts/components/cash-book-page";

export const metadata = { title: "Cash book" };

export default function Page() {
  return (
    <PageContainer plain>
      <CashBookPage />
    </PageContainer>
  );
}
