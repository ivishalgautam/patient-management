"use client";
import { Label } from "@radix-ui/react-label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { useForm } from "react-hook-form";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/lib/toast";
import { createClinic, fetchClinic } from "@/services/clinic-service";
import Spinner from "@/components/shared/spinner";
import { useEffect } from "react";
import { clinicSchema } from "@/schemas/clinic";

export default function ClinicForm({ type = "create", id, updateMutation }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
  } = useForm({
    resolver: zodResolver(clinicSchema),
  });
  const { data, isLoading, isError, error } = useQuery({
    queryFn: () => fetchClinic(id),
    queryKey: [`clinic-${id}`],
    enabled: !!id && !!(type === "edit"),
  });

  const createMutation = useMutation({
    mutationFn: createClinic,
    onSuccess: (data) => router.replace("/clinics"),
    onError: (error) => toast.error(error?.message || "Error creating."),
    onSettled: () => queryClient.invalidateQueries(["clinics-context"]),
  });

  const onSubmit = async (data) => {
    // const payload = {
    //   name: data.name,
    //   address: data.address,
    // };
    if (type === "edit") {
      updateMutation.mutate(data);
    }
    if (type === "create") {
      createMutation.mutate(data);
    }
  };

  useEffect(() => {
    if (data) {
      reset(data);
    }
  }, [data, reset]);

  if (type === "edit" && isLoading) return <Spinner />;
  if (type === "edit" && isError) return error?.message ?? "error";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full">
      <div className="space-y-4">
        <div className="grid w-full grid-cols-2 gap-4">
          {/* name */}
          <div>
            <Label>Clinic Name</Label>
            <Input {...register("name")} placeholder="Enter clinic name" />
            {errors.name && (
              <span className="text-red-500">{errors.name.message}</span>
            )}
          </div>

          {/* address */}
          <div>
            <Label>Clinic Address</Label>
            <Input
              {...register("address")}
              placeholder="Enter clinic address"
            />
            {errors.address && (
              <span className="text-red-500">{errors.address.message}</span>
            )}
          </div>

          {/* max_patients_per_slot */}
          <div>
            <Label>Max patients per slot</Label>
            <Input
              type="number"
              {...register("max_patients_per_slot", { valueAsNumber: true })}
              placeholder="Enter max patients per slot"
            />
          </div>
        </div>
        <Button className="" disabled={createMutation.isLoading}>
          Submit
          {createMutation.isLoading && (
            <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
          )}
        </Button>
      </div>
    </form>
  );
}
