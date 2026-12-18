"use client";
import BannerForm from "@/features/banners/components/banner-form";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import { updateBanner } from "@/services/banner-service";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";
import { toast } from "@/lib/toast";

export default function EditBannerPage({ params: { id } }) {
  const router = useRouter();
  const updateMutation = useMutation({
    mutationFn: (data) => updateBanner(id, data),
    onSuccess: () => router.replace("/banners"),
    onError: (error) => toast.error(error?.message || "Error creating."),
  });

  return (
    <PageContainer>
      <Heading title={"Update Banner"} description={"Update banner"} />
      <BannerForm updateMutation={updateMutation} id={id} type="edit" />
    </PageContainer>
  );
}
