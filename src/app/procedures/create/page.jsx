"use client";

import ProcedureForm from "@/features/procedures/components/procedure-form";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import { createProcedure } from "@/services/procedure-service";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";

export default function ProcedureCreatePage() {
  const router = useRouter();

  const createMutation = useMutation({
    mutationFn: createProcedure,
    onSuccess: () => router.replace("/procedures"),
    onError: (error) => toast.error(error?.message || "Error creating."),
  });

  return (
    <PageContainer>
      <Heading title={"Create Procedure"} description={"Create procedure."} />
      <ProcedureForm createMutation={createMutation} />
    </PageContainer>
  );
}
