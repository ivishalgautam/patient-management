"use client";
import PageContainer from "@/components/layout/page-container";
import DentalChartPage from "@/features/dental-chart/components/dental-chart-page";

export default function Page({ params: { id } }) {
  return (
    <PageContainer className="min-h-[calc(100vh-3.2rem)]">
      <DentalChartPage patientId={id} />
    </PageContainer>
  );
}
