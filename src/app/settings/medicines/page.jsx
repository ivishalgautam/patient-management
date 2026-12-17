import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import MedicinesPage from "@/features/prescriptions/components/medicines-page";

export const metadata = { title: "Medicines & templates" };

export default function Page() {
  return (
    <PageContainer plain className="space-y-4">
      <Heading title="Medicines & templates" description="Your medicine list and the prescriptions you write often." />
      <MedicinesPage />
    </PageContainer>
  );
}
