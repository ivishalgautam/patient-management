"use client";
import BlockSlotForm from "@/features/slots/components/block-slot-form";
import PageContainer from "@/components/layout/page-container";
import Spinner from "@/components/shared/spinner";
import { Heading } from "@/components/ui/heading";
import { createBlockSlot } from "@/services/block-slot-service";
import { getByClinicId } from "@/services/slot-service";
import { ClinicContext } from "@/providers/clinic-provider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useContext } from "react";
import { toast } from "@/lib/toast";

export default function CreateBlockSlotPage({ params: { type } }) {
  const { clinic, isClinicLoading } = useContext(ClinicContext);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data: slot, isLoading } = useQuery({
    queryKey: [`slots-${clinic.id}`],
    queryFn: () => getByClinicId(clinic.id),
    enabled: !!clinic.id,
  });

  const createMutation = useMutation({
    mutationFn: createBlockSlot,
    onSuccess: (data) => {
      toast.success("Blocked");
      router.replace(`/slots/blocked/${type === "date" ? "dates" : "slots"}`);
    },
    onError: (error) => {
      toast.error(error?.message ?? "Error");
    },
  });

  const handleCreate = (data) => {
    createMutation.mutate(data);
  };

  if (isLoading) return <Spinner />;

  return (
    <PageContainer>
      <Heading
        title={`Block ${type}`}
        description={`You can block any ${type} according to your need.`}
      />
      <div className="mt-4">
        <BlockSlotForm
          type={type}
          slots={slot?.slots ?? []}
          clinic={clinic}
          handleCreate={handleCreate}
        />
      </div>
    </PageContainer>
  );
}
