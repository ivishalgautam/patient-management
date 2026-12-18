"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/patient-messages-service";
import { errorMessage } from "@/hooks/use-leads-module";

export const pmKeys = {
  all: ["patient-messages"],
  settings: ["patient-messages", "settings"],
  preview: (kind) => ["patient-messages", "preview", kind],
  broadcasts: ["patient-messages", "broadcasts"],
  log: ["patient-messages", "log"],
};

const data = (res) => res?.data;

function useAction(fn, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(pmKeys.all);
      const message = typeof success === "function" ? success(res) : success;
      if (message) toast.success(message);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export const useMessageSettings = () => useQuery({ queryKey: pmKeys.settings, queryFn: () => api.getMessageSettings().then(data) });
export const useRulePreview = (kind) => useQuery({ queryKey: pmKeys.preview(kind), queryFn: () => api.previewMessageRule(kind).then(data) });
// Lists refresh while something is being sent.
export const useBroadcasts = () =>
  useQuery({
    queryKey: pmKeys.broadcasts,
    queryFn: () => api.getBroadcasts().then(data),
    refetchInterval: (rows) => (rows?.some((b) => b.status === "sending") ? 3000 : false),
  });
export const usePatientMessageLog = (params) =>
  useQuery({ queryKey: [...pmKeys.log, params], queryFn: () => api.getPatientMessages(params), keepPreviousData: true, refetchInterval: 10_000 });
export const useAudienceCount = (audience, enabled = true) =>
  useQuery({ queryKey: ["patient-messages", "audience", audience], queryFn: () => api.countAudience(audience).then(data), enabled, keepPreviousData: true });

export const useSaveRule = () => useAction(({ kind, ...body }) => api.saveMessageRule(kind, body), { success: "Saved." });
export const useRunNow = () => useAction(api.runMessagesNow, { success: (r) => r.message });
export const useCreateBroadcast = (opts) => useAction(api.createBroadcast, { success: "Saved as a draft.", ...opts });
export const useStartBroadcast = () => useAction(api.startBroadcast, { success: "Sending." });
export const useRetryMessages = () => useAction(api.retryPatientMessages, { success: (r) => `Retrying ${r.data.retried} message(s).` });
