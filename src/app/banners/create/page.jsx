"use client";
import BannerForm from "@/features/banners/components/banner-form";
import PageContainer from "@/components/layout/page-container";
import { Heading } from "@/components/ui/heading";
import { createBanner } from "@/services/banner-service";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";
import { toast } from "@/lib/toast";

export default function CreateBannerPage() {
  const router = useRouter();
  const createMutation = useMutation({
    mutationFn: createBanner,
    onSuccess: () => router.replace("/banners"),
    onError: (error) => toast.error(error?.message || "Error creating."),
  });
  return (
    <PageContainer>
      <Heading title={"Create Banner"} description={"Create banner"} />

      <BannerForm createMutation={createMutation} />
    </PageContainer>
  );
}
