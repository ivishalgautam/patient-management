"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/whatsapp-service";
import { errorMessage } from "@/hooks/use-leads-module";

export const waKeys = {
  settings: ["whatsapp", "settings"],
  templates: ["whatsapp", "templates"],
  conversations: ["whatsapp", "conversations"],
  conversation: (id) => ["whatsapp", "conversation", id],
  messages: (id) => ["whatsapp", "messages", id],
  campaigns: ["whatsapp", "campaigns"],
  campaign: (id) => ["whatsapp", "campaign", id],
  lead: (id) => ["whatsapp", "lead", id],
};

const data = (res) => res?.data;

function useAction(fn, { invalidate = [], success, onSuccess, silent = false } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      invalidate.forEach((key) => queryClient.invalidateQueries(typeof key === "function" ? key(vars, res) : key));
      if (success) toast.success(typeof success === "function" ? success(res) : success);
      onSuccess?.(res, vars);
    },
    onError: (error) => !silent && toast.error(errorMessage(error)),
  });
}

// reads
export const useWhatsappSettings = () => useQuery({ queryKey: waKeys.settings, queryFn: () => api.getWhatsappSettings().then(data) });
export const useWhatsappTemplates = (params = {}) =>
  useQuery({ queryKey: [...waKeys.templates, params], queryFn: () => api.getWhatsappTemplates(params).then(data) });
// The inbox polls so new customer messages appear without a refresh.
export const useWhatsappConversations = (params = {}) =>
  useQuery({
    queryKey: [...waKeys.conversations, params],
    queryFn: () => api.getWhatsappConversations(params),
    refetchInterval: 10_000,
    keepPreviousData: true,
  });
export const useWhatsappMessages = (id) =>
  useQuery({ queryKey: waKeys.messages(id), queryFn: () => api.getWhatsappMessages(id).then(data), enabled: !!id, refetchInterval: 5_000 });
export const useLeadWhatsappConversation = (leadId, enabled = true) =>
  useQuery({ queryKey: waKeys.lead(leadId), queryFn: () => api.getLeadWhatsappConversation(leadId).then(data), enabled: !!leadId && enabled });
export const useWhatsappCampaigns = () => useQuery({ queryKey: waKeys.campaigns, queryFn: () => api.getWhatsappCampaigns() });
export const useWhatsappCampaign = (id, params = {}) =>
  useQuery({
    queryKey: [...waKeys.campaign(id), params],
    queryFn: () => api.getWhatsappCampaign(id, params).then(data),
    enabled: !!id,
    refetchInterval: (c) => (c?.status === "SENDING" ? 3000 : false),
  });

// writes
export const useSaveWhatsappSettings = (opts) =>
  useAction(api.saveWhatsappSettings, { invalidate: [waKeys.settings], success: "WhatsApp connected.", ...opts });
export const useDisconnectWhatsapp = () => useAction(api.disconnectWhatsapp, { invalidate: [waKeys.settings], success: "WhatsApp disconnected." });
export const useCreateWhatsappTemplate = (opts) =>
  useAction(api.createWhatsappTemplate, { invalidate: [waKeys.templates], success: "Template submitted to Meta for review.", ...opts });
export const useSyncWhatsappTemplates = (opts) =>
  useAction(api.syncWhatsappTemplates, {
    invalidate: [waKeys.templates],
    success: (res) => `Synced ${res?.data?.synced ?? 0} template(s) from Meta.`,
    ...opts,
  });
export const useDeleteWhatsappTemplate = () => useAction(api.deleteWhatsappTemplate, { invalidate: [waKeys.templates], success: "Template moved to Deleted." });
export const useRestoreWhatsappTemplate = () => useAction(api.restoreWhatsappTemplate, { invalidate: [waKeys.templates], success: "Template restored." });
export const useSendWhatsappMessage = (conversationId, opts) =>
  useAction((body) => api.sendWhatsappMessage(conversationId, body), {
    invalidate: [waKeys.messages(conversationId), waKeys.conversations],
    ...opts,
  });
export const useMarkWhatsappUnread = () => useAction(api.markWhatsappUnread, { invalidate: [waKeys.conversations] });
export const useDeleteWhatsappConversation = (opts) =>
  useAction(api.deleteWhatsappConversation, { invalidate: [waKeys.conversations], success: "Chat deleted.", ...opts });
export const useStartWhatsappConversation = (opts) =>
  useAction(api.startWhatsappConversation, { invalidate: [waKeys.conversations], success: "Message sent.", ...opts });
export const useEnsureWhatsappConversation = (opts) =>
  useAction(api.ensureWhatsappConversation, { invalidate: [waKeys.conversations], silent: true, ...opts });
export const useCreateWhatsappCampaign = (opts) =>
  useAction(api.createWhatsappCampaign, { invalidate: [waKeys.campaigns], success: "Campaign created.", ...opts });
export const useStartWhatsappCampaign = () =>
  useAction(api.startWhatsappCampaign, { invalidate: [waKeys.campaigns, (id) => waKeys.campaign(id)], success: "Campaign is sending." });
export const useRetryWhatsappCampaign = () =>
  useAction(({ id, ...body }) => api.retryWhatsappCampaign(id, body), {
    invalidate: [waKeys.campaigns, ({ id }) => waKeys.campaign(id)],
    success: "Retrying failed messages.",
  });
