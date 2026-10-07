import { Suspense } from "react";
import { serialize, searchParamsCache } from "@/lib/searchparams";
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton";
import { Heading } from "@/components/ui/heading";
import PageContainer from "@/components/layout/page-container";
import ClinicTableActions from "@/features/payments/components/list/table-actions";
import Listing from "@/features/payments/components/list/listing";
import TableActions from "@/features/payments/components/list/table-actions";

export const metadata = {
  title: "Payments",
};

export default async function TreatmentPlan({ searchParams, params: { id } }) {
  searchParamsCache.parse(searchParams);
  const key = serialize({ ...searchParams });
  return (
    <PageContainer>
      <Heading
        title={"Payments"}
        description={"Manage Payments (Create, Update, Delete)."}
      />

      <TableActions />

      <Suspense
        key={key}
        fallback={<DataTableSkeleton columnCount={4} rowCount={10} />}
      >
        <Listing patientId={id} />
      </Suspense>
    </PageContainer>
  );
}
