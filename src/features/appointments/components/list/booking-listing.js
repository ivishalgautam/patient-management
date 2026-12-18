"use client";
import { useContext, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { useRouter, useSearchParams } from "next/navigation";

import { DataTable } from "@/components/ui/table/data-table";
import React from "react";
import CommandMenu from "@/components/command-menu";

import { columns } from "@/features/appointments/components/list/columns";
import { DataTableSkeleton } from "@/components/ui/table/data-table-skeleton";
import { ClinicContext } from "@/providers/clinic-provider";
import { deleteSlotById } from "@/services/slot-service";
import {
  fetchBookingsByClinicId,
  updateBookingStatus,
} from "@/services/booking-service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchFormattedServices } from "@/services/service-service";

export default function BookingsListing() {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const searchParamsStr = searchParams.toString();
  const { clinic } = useContext(ClinicContext);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: [`bookings-${clinic.id}`, searchParamsStr],
    queryFn: () => fetchBookingsByClinicId(searchParamsStr, clinic.id),
    enabled: !!clinic.id && !!searchParamsStr,
  });

  const deleteMutation = useMutation(deleteSlotById, {
    onSuccess: () => {
      toast.success("Booking deleted.");
      queryClient.invalidateQueries([`bookings-${clinic.id}`]);
    },
    onError: (error) => {
      toast.error(error?.message ?? "error deleting!");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, data }) => updateBookingStatus(id, data),
    onSuccess: ({ data }) => {
      if (data.status === "completed") {
        router.push(`/patients/${data.patient_id}`);
      }
      toast.success("Updated.");
    },
    onMutate: (currData) => {
      const prevData = queryClient.getQueryData([`bookings-${clinic.id}`]);
      queryClient.setQueryData(
        [`bookings-${clinic.id}`, searchParamsStr],
        (old) => {
          return {
            ...old,
            bookings: old.bookings.map((b) =>
              b.id === currData.id ? { ...b, ...currData.data } : b,
            ),
          };
        },
      );

      return prevData;
    },
    onError: (err) => {
      toast.error(err?.message ?? "error updating!");
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [`bookings-${clinic.id}`],
      });
    },
  });

  const handleStatus = async (id, data) => {
    if (data.status === "completed") {
      setOpen(true);
      setId(id);
    } else {
      updateStatusMutation.mutate({ id, data });
    }
  };

  const handleDelete = async (data) => {
    const confirmation = confirm("Are you sure?");
    if (confirmation) {
      deleteMutation.mutate(data);
    }
  };

  useEffect(() => {
    if (!searchParamsStr) {
      const params = new URLSearchParams();
      params.set("page", 1);
      params.set("limit", 10);
      router.replace(`?${params.toString()}`);
    }
  }, [searchParamsStr, router]);

  if (isLoading) return <DataTableSkeleton columnCount={6} rowCount={10} />;
  if (isError) return error?.message ?? "error";

  return (
    <div className="border-input w-full rounded-lg">
      <DataTable
        columns={columns(handleStatus, handleDelete)}
        data={data?.bookings ?? []}
        totalItems={data?.total ?? 0}
      />
      <StartAppointmentDialog
        {...{ open, setOpen, id, updateStatusMutation }}
      />
    </div>
  );
}

function StartAppointmentDialog({ open, setOpen, id, updateStatusMutation }) {
  const [selectedService, setSelectedService] = useState(null);
  const { data: services, isLoading } = useQuery({
    queryKey: [`services`],
    queryFn: fetchFormattedServices,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Edit Profile</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Service</DialogTitle>
          <DialogDescription>{"Select a service."}</DialogDescription>
        </DialogHeader>
        <div>
          <Label>Service</Label>
          <CommandMenu
            data={services ?? []}
            value={selectedService}
            onChange={setSelectedService}
            isLoading={isLoading}
            placeholder="Select service"
            returnOption
          />
        </div>
        <DialogFooter>
          <Button
            type="submit"
            onClick={() => {
              if (!selectedService) {
                return alert("Select a service");
              }
              updateStatusMutation.mutate({
                id,
                data: {
                  status: "completed",
                  service_id: selectedService.value,
                },
              });
            }}
          >
            Start
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
