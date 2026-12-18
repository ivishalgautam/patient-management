"use client";
import DoctorCreateForm from "@/features/users/components/doctor-form";
import UserForm from "@/features/users/components/user-form";
import PageContainer from "@/components/layout/page-container";
import Spinner from "@/components/shared/spinner";
import { updateUser } from "@/services/users-service";
import { MainContext } from "@/providers/auth-provider";
import { useMutation } from "@tanstack/react-query";
import React, { useContext } from "react";
import { toast } from "@/lib/toast";

export default function Page() {
  const { user, isUserLoading } = useContext(MainContext);

  const updateMutation = useMutation({
    mutationFn: (data) => updateUser(data, user.id),
    onSuccess: () => toast.success("Updated"),
    onError: (err) =>
      toast.error(err?.response?.data?.message ?? "Error updating"),
  });

  if (isUserLoading) return <Spinner />;
  if (!user) return;

  return (
    <PageContainer>
      {user.role === "doctor" ? (
        <DoctorCreateForm
          id={user.id}
          type={"edit"}
          updateMutation={updateMutation}
        />
      ) : (
        <UserForm id={user.id} type={"edit"} updateMutation={updateMutation} />
      )}
    </PageContainer>
  );
}
