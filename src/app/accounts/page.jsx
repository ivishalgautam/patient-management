import Spinner from "@/components/shared/spinner";
import React, { Suspense } from "react";
import Accounts from "@/features/accounts/components/list/accounts-data";

export default function AcountsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Accounts />
    </Suspense>
  );
}
