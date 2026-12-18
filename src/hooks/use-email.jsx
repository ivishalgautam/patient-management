"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/email-service";
import { errorMessage } from "@/hooks/use-leads-module";
import { pmKeys } from "@/hooks/use-patient-messages";

export const emailKeys = {
  all: ["email"],
  settings: ["email", "settings"],
  accounts: ["email", "accounts"],
  messages: ["email", "messages"],
  message: (id) => ["email", "message", id],
  templateMeta: ["email", "template-meta"],
  templates: ["email", "templates"],
  template: (id) => ["email", "template", id],
  campaigns: ["email", "campaigns"],
  campaign: (id) => ["email", "campaign", id],
  recipients: (id) => ["email", "recipients", id],
  rules: ["email", "rules"],
  runs: ["email", "runs"],
};

const data = (res) => res?.data;

// Mutations toast the server's message (or `success`) and refresh `invalidate`.
function useAction(fn, { invalidate = [], success, onSuccess, silent = false } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      invalidate.forEach((key) => queryClient.invalidateQueries(typeof key === "function" ? key(vars, res) : key));
      const message = success ? (typeof success === "function" ? success(res) : success) : res?.message;
      if (message && !silent) toast.success(message);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

// --- reads -------------------------------------------------------------------
export const useEmailSettings = () => useQuery({ queryKey: emailKeys.settings, queryFn: () => api.getEmailSettings().then(data) });
export const useEmailAccounts = (options = {}) =>
  useQuery({ queryKey: emailKeys.accounts, queryFn: () => api.getEmailAccounts().then(data), ...options });
// The mailbox polls so synced mail and send results show up without a refresh.
export const useEmailMessages = (params = {}, options = {}) =>
  useQuery({
    queryKey: [...emailKeys.messages, params],
    queryFn: () => api.getEmailMessages(params),
    refetchInterval: 15_000,
    keepPreviousData: true,
    ...options,
  });
export const useEmailMessage = (id) =>
  useQuery({
    queryKey: emailKeys.message(id),
    queryFn: () => api.getEmailMessage(id).then(data),
    enabled: !!id,
    refetchInterval: (m) => (m?.thread?.some((t) => t.status === "queued") ? 3000 : false),
  });
export const useEmailTemplateMeta = () =>
  useQuery({ queryKey: emailKeys.templateMeta, queryFn: () => api.getEmailTemplateMeta().then(data), staleTime: Infinity });
export const useEmailTemplates = (params = {}) =>
  useQuery({ queryKey: [...emailKeys.templates, params], queryFn: () => api.getEmailTemplates(params).then(data) });
export const useEmailTemplate = (id) =>
  useQuery({ queryKey: emailKeys.template(id), queryFn: () => api.getEmailTemplate(id).then(data), enabled: !!id });
export const useEmailCampaigns = () =>
  useQuery({
    queryKey: emailKeys.campaigns,
    queryFn: () => api.getEmailCampaigns().then(data),
    refetchInterval: (rows) => (rows?.some((c) => c.status === "sending") ? 4000 : false),
  });
export const useEmailCampaign = (id) =>
  useQuery({
    queryKey: emailKeys.campaign(id),
    queryFn: () => api.getEmailCampaign(id).then(data),
    enabled: !!id,
    refetchInterval: (c) => (c?.status === "sending" ? 3000 : false),
  });
export const useEmailRecipients = (id, params = {}, sending = false) =>
  useQuery({
    queryKey: [...emailKeys.recipients(id), params],
    queryFn: () => api.getEmailRecipients(id, params).then(data),
    enabled: !!id,
    refetchInterval: sending ? 3000 : false,
  });
export const useEmailRules = () => useQuery({ queryKey: emailKeys.rules, queryFn: () => api.getEmailRules().then(data) });
export const useEmailTriggers = () =>
  useQuery({ queryKey: ["email", "triggers"], queryFn: () => api.getEmailTriggers().then(data), staleTime: Infinity });
export const useEmailRuns = (params = {}) =>
  useQuery({ queryKey: [...emailKeys.runs, params], queryFn: () => api.getEmailRuns(params), keepPreviousData: true });

// --- writes ------------------------------------------------------------------
// Patient messages shows whether email is set up, so account changes refresh it.
const accountKeys = [emailKeys.accounts, emailKeys.settings, pmKeys.settings];

export const useSaveEmailSettings = (opts) => useAction(api.saveEmailSettings, { invalidate: accountKeys, ...opts });
export const useCreateEmailAccount = (opts) => useAction(api.createEmailAccount, { invalidate: accountKeys, ...opts });
export const useUpdateEmailAccount = (opts) => useAction(api.updateEmailAccount, { invalidate: accountKeys, ...opts });
export const useTestEmailAccount = () => useAction(api.testEmailAccount, { invalidate: accountKeys });
export const useSetDefaultEmailAccount = () => useAction(api.setDefaultEmailAccount, { invalidate: accountKeys });
export const useDeleteEmailAccount = () => useAction(api.deleteEmailAccount, { invalidate: accountKeys });
export const useSyncEmail = () => useAction(api.syncEmail, { invalidate: [emailKeys.messages, emailKeys.accounts] });

export const useSendEmail = (opts) => useAction(api.sendEmail, { invalidate: [emailKeys.messages], ...opts });
export const useReplyToEmail = (opts) =>
  useAction(api.replyToEmail, { invalidate: [emailKeys.messages, (vars) => emailKeys.message(vars.id)], ...opts });
export const useMoveEmail = (opts) =>
  useAction(api.moveEmail, {
    invalidate: [emailKeys.messages],
    success: (res) => (res?.data?.folder === "trash" ? "Moved to Trash." : "Moved."),
    ...opts,
  });
export const useMarkEmailRead = () => useAction(api.markEmailRead, { invalidate: [emailKeys.messages, emailKeys.accounts], silent: true });
export const useRetryEmail = () => useAction(api.retryEmail, { invalidate: [emailKeys.all] });
export const useDeleteEmail = (opts) => useAction(api.deleteEmail, { invalidate: [emailKeys.messages], ...opts });

export const useCreateEmailTemplate = (opts) => useAction(api.createEmailTemplate, { invalidate: [emailKeys.templates], ...opts });
export const useUpdateEmailTemplate = (opts) =>
  useAction(api.updateEmailTemplate, { invalidate: [emailKeys.templates, (vars) => emailKeys.template(vars.id)], ...opts });
export const useDuplicateEmailTemplate = (opts) => useAction(api.duplicateEmailTemplate, { invalidate: [emailKeys.templates], ...opts });
export const useDeleteEmailTemplate = () => useAction(api.deleteEmailTemplate, { invalidate: [emailKeys.templates] });

// Campaign actions take the id (or { id, ... }) and refresh that campaign.
const campaignId = (vars) => vars?.id ?? vars;
const campaignKeys = [emailKeys.campaigns, (v) => emailKeys.campaign(campaignId(v)), (v) => emailKeys.recipients(campaignId(v))];
export const useCreateEmailCampaign = (opts) => useAction(api.createEmailCampaign, { invalidate: [emailKeys.campaigns], ...opts });
export const useUpdateEmailCampaign = (opts) => useAction(api.updateEmailCampaign, { invalidate: campaignKeys, ...opts });
export const useDeleteEmailCampaign = (opts) => useAction(api.deleteEmailCampaign, { invalidate: [emailKeys.campaigns], ...opts });
export const useUploadEmailRecipients = (opts) => useAction(api.uploadEmailRecipients, { invalidate: campaignKeys, ...opts });
export const useSendCampaignNow = () => useAction(api.sendEmailCampaignNow, { invalidate: campaignKeys });
export const useScheduleCampaign = (opts) => useAction(api.scheduleEmailCampaign, { invalidate: campaignKeys, ...opts });
export const useCancelCampaign = () => useAction(api.cancelEmailCampaign, { invalidate: campaignKeys });

export const useCreateEmailRule = (opts) => useAction(api.createEmailRule, { invalidate: [emailKeys.rules], ...opts });
export const useUpdateEmailRule = (opts) => useAction(api.updateEmailRule, { invalidate: [emailKeys.rules], ...opts });
export const useDeleteEmailRule = () => useAction(api.deleteEmailRule, { invalidate: [emailKeys.rules] });
