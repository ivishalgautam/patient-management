"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as api from "@/services/email-service";
import { errorMessage } from "@/hooks/use-leads-module";
import { pmKeys } from "@/hooks/use-patient-messages";

const KEY = ["email-settings"];

function useAction(fn, { onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(KEY);
      queryClient.invalidateQueries(pmKeys.settings); // "email set up?" on Patient messages
      if (res?.message) toast.success(res.message);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export const useEmailSettings = () => useQuery({ queryKey: KEY, queryFn: () => api.getEmailSettings().then((r) => r?.data) });
export const useSaveEmailSettings = (opts) => useAction(api.saveEmailSettings, opts);
export const useRemoveEmailSettings = () => useAction(api.removeEmailSettings);
export const useSendTestEmail = () => useAction(api.sendTestEmail);
