import PageContainer from "@/components/layout/page-container";
import IncomeExpenditure from "@/features/accounts/components/income-expenditure";

export const metadata = { title: "Income & expenditure" };

export default function Page() {
  return (
    <PageContainer plain>
      <IncomeExpenditure />
    </PageContainer>
  );
}
