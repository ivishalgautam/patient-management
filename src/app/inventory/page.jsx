import PageContainer from "@/components/layout/page-container";
import InventoryPage from "@/features/inventory/components/inventory-page";

export const metadata = { title: "Inventory" };

export default function Page() {
  return (
    <PageContainer plain>
      <InventoryPage />
    </PageContainer>
  );
}
