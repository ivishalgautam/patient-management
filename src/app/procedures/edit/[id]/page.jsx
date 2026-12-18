"use client";

import ProcedureForm from "@/features/procedures/components/procedure-form";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import { updateProcedure } from "@/services/procedure-service";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";

export default function ProcedureEditPage({ params: { id } }) {
  const router = useRouter();
  const updateMutation = useMutation({
    mutationFn: (data) => updateProcedure(id, data),
    onSuccess: () => router.replace("/procedures"),
    onError: (error) => toast.error(error?.message || "Error creating."),
  });

  return (
    <PageContainer>
      <Heading title={"Edit Procedure"} description={"Edit procedure."} />
      <ProcedureForm updateMutation={updateMutation} type="edit" id={id} />
    </PageContainer>
  );
}
