import PageContainer from "@/components/layout/page-container";
import ExpensesPage from "@/features/accounts/components/expenses-page";

export const metadata = { title: "Expenses" };

export default function Page() {
  return (
    <PageContainer plain>
      <ExpensesPage />
    </PageContainer>
  );
}
