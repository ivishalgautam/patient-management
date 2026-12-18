"use client";
import DoctorCreateForm from "@/features/users/components/doctor-form";
import PatientCreateForm from "@/features/patients/components/patient-form";
import UserForm from "@/features/users/components/user-form";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import { updateUser } from "@/services/users-service";
import { useMutation } from "@tanstack/react-query";
import React from "react";
import { toast } from "@/lib/toast";

export default function Page({ params: { id, role } }) {
  const updateMutation = useMutation({
    mutationFn: (data) => updateUser(data, id),
    onSuccess: () => {},
    onSettled: () => toast.success("Updated"),
  });

  return (
    <PageContainer>
      <Heading
        title={`Edit ${role === "doctor" ? "Doctor" : role === "patient" ? "Patient" : ""}`}
      />
      {role === "doctor" ? (
        <DoctorCreateForm id={id} type="edit" updateMutation={updateMutation} />
      ) : role === "patient" ? (
        <PatientCreateForm
          id={id}
          type="edit"
          updateMutation={updateMutation}
        />
      ) : (
        <UserForm id={id} type="edit" updateMutation={updateMutation} />
      )}
    </PageContainer>
  );
}
