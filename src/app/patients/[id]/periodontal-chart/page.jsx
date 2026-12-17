"use client";
import PageContainer from "@/components/layout/page-container";
import PerioChartPage from "@/features/dental-chart/components/perio-chart-page";

export default function Page({ params: { id } }) {
  return (
    <PageContainer className="min-h-[calc(100vh-3.2rem)]">
      <PerioChartPage patientId={id} />
    </PageContainer>
  );
}
