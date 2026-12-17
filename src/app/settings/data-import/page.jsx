import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import DataImportPage from "@/features/data-import/components/data-import-page";

export const metadata = { title: "Import data" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Import data" description="Bring patients, treatments and payments over from Dentee or any spreadsheet." />
      <DataImportPage />
    </PageContainer>
  );
}
