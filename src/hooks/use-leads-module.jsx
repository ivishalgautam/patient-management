"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as api from "@/services/leads-module-service";
import http from "@/utils/http";
import { endpoints } from "@/utils/endpoints";

// Query keys for the Leads module, in one place so mutations can
// invalidate exactly what they change.
export const leadKeys = {
  pipelines: ["pipelines"],
  pipeline: (id) => ["pipelines", id],
  customFields: ["custom-fields"],
  tags: ["tags"],
  owners: ["lead-owners"],
  leads: ["leads"],
  leadList: (params) => ["leads", "list", params],
  lead: (id) => ["leads", "detail", id],
  timeline: (id) => ["leads", "timeline", id],
  followUps: ["leads", "follow-ups"],
  forms: ["forms"],
  form: (id) => ["forms", id],
  integrations: ["integrations"],
  integration: (id) => ["integrations", id],
  events: (id, params) => ["integrations", id, "events", params],
  jobs: ["failed-jobs"],
  features: ["practice-features"],
  imports: ["lead-imports"],
  leadImport: (id) => ["lead-imports", id],
};

const data = (res) => res?.data;
export const errorMessage = (error) => error?.message ?? error?.response?.data?.message ?? "Something went wrong.";

// Mutation helper: toast + invalidate.
function useAction(fn, { invalidate = [], success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      invalidate.forEach((key) => queryClient.invalidateQueries(typeof key === "function" ? key(vars) : key));
      if (success) toast.success(typeof success === "function" ? success(res) : success);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

// --- reads -------------------------------------------------------------------
export const usePipelines = (params = {}) =>
  useQuery({ queryKey: [...leadKeys.pipelines, params], queryFn: () => api.getPipelines(params).then(data) });
export const usePipeline = (id) =>
  useQuery({ queryKey: leadKeys.pipeline(id), queryFn: () => api.getPipeline(id).then(data), enabled: !!id });
export const useCustomFields = (params = {}) =>
  useQuery({ queryKey: [...leadKeys.customFields, params], queryFn: () => api.getCustomFields(params).then(data) });
export const useTags = () => useQuery({ queryKey: leadKeys.tags, queryFn: () => api.getTags().then(data) });
export const useOwners = () =>
  useQuery({ queryKey: leadKeys.owners, queryFn: () => api.getOwners().then(data), staleTime: 60_000 });
export const useLeads = (params, options = {}) =>
  useQuery({
    queryKey: leadKeys.leadList(params),
    queryFn: () => api.getLeads(params),
    keepPreviousData: true,
    ...options,
  });
export const useLead = (id) =>
  useQuery({ queryKey: leadKeys.lead(id), queryFn: () => api.getLead(id).then(data), enabled: !!id });
export const useLeadTimeline = (id) =>
  useQuery({ queryKey: leadKeys.timeline(id), queryFn: () => api.getLeadTimeline(id).then(data), enabled: !!id });
export const useDueFollowUps = () =>
  useQuery({ queryKey: leadKeys.followUps, queryFn: () => api.getDueFollowUps().then(data) });
export const useConversionCandidates = (id, enabled) =>
  useQuery({
    queryKey: ["leads", "candidates", id],
    queryFn: () => api.getConversionCandidates(id).then(data),
    enabled: !!id && enabled,
  });
export const useForms = () => useQuery({ queryKey: leadKeys.forms, queryFn: () => api.getForms().then(data) });
export const useForm = (id) =>
  useQuery({ queryKey: leadKeys.form(id), queryFn: () => api.getForm(id).then(data), enabled: !!id });
export const useIntegrationProviders = () =>
  useQuery({ queryKey: ["integration-providers"], queryFn: () => api.getIntegrationProviders().then(data) });
export const useIntegrations = () =>
  useQuery({ queryKey: leadKeys.integrations, queryFn: () => api.getIntegrations().then(data) });
export const useIntegration = (id) =>
  useQuery({ queryKey: leadKeys.integration(id), queryFn: () => api.getIntegration(id).then(data), enabled: !!id });
export const useIntegrationEvents = (id, params) =>
  useQuery({
    queryKey: leadKeys.events(id, params),
    queryFn: () => api.getIntegrationEvents(id, params),
    enabled: !!id,
    keepPreviousData: true,
  });
export const useClinicOptions = () =>
  useQuery({
    queryKey: ["clinic-options"],
    queryFn: async () => (await http().get(endpoints.clinics.getAll)).data?.clinics ?? [],
    staleTime: 60_000,
  });
export const usePracticeFeatures = () =>
  useQuery({ queryKey: leadKeys.features, queryFn: () => api.getPracticeFeatures().then(data) });
export const useLeadImports = (params) =>
  useQuery({ queryKey: [...leadKeys.imports, "list", params], queryFn: () => api.getLeadImports(params), keepPreviousData: true });
// Polls while the import is queued or running.
export const useLeadImport = (id) =>
  useQuery({
    queryKey: leadKeys.leadImport(id),
    queryFn: () => api.getLeadImport(id).then(data),
    enabled: !!id,
    refetchInterval: (row) => (row && ["queued", "running"].includes(row.status) ? 2000 : false),
    refetchIntervalInBackground: true,
  });
// importStatus in the key refreshes the rows as the import progresses.
export const useLeadImportRows = (id, params, importStatus) =>
  useQuery({
    queryKey: [...leadKeys.leadImport(id), "rows", params, importStatus],
    queryFn: () => api.getLeadImportRows(id, params),
    enabled: !!id,
    keepPreviousData: true,
    refetchInterval: ["queued", "running"].includes(importStatus) ? 3000 : false,
    refetchIntervalInBackground: true,
  });
export const useFailedJobs = (params) =>
  useQuery({ queryKey: [...leadKeys.jobs, params], queryFn: () => api.getFailedJobs(params) });

// --- writes ------------------------------------------------------------------
const pipelinesChanged = [leadKeys.pipelines];
export const useCreatePipeline = (opts) =>
  useAction(api.createPipeline, { invalidate: pipelinesChanged, success: "Pipeline created.", ...opts });
export const useUpdatePipeline = () =>
  useAction(({ id, ...body }) => api.updatePipeline(id, body), { invalidate: pipelinesChanged, success: "Pipeline saved." });
export const useDeletePipeline = () =>
  useAction(api.deletePipeline, { invalidate: pipelinesChanged, success: "Pipeline deleted." });
export const useSetDefaultPipeline = () =>
  useAction(api.setDefaultPipeline, { invalidate: pipelinesChanged, success: "Default pipeline changed." });
export const useArchivePipeline = () =>
  useAction(({ id, archived }) => api.archivePipeline(id, archived), { invalidate: pipelinesChanged, success: (r) => r.message });
export const useSetPipelineMembers = () =>
  useAction(({ id, userIds }) => api.setPipelineMembers(id, userIds), { invalidate: pipelinesChanged, success: "Members saved." });
export const useAddStage = () =>
  useAction(({ pipelineId, ...body }) => api.addStage(pipelineId, body), { invalidate: pipelinesChanged, success: "Stage added." });
export const useUpdateStage = () =>
  useAction(({ id, ...body }) => api.updateStage(id, body), { invalidate: pipelinesChanged, success: "Stage saved." });
export const useDeleteStage = () =>
  useAction(api.deleteStage, { invalidate: pipelinesChanged, success: "Stage deleted." });
export const useReorderStages = () =>
  useAction(({ pipelineId, stageIds }) => api.reorderStages(pipelineId, stageIds), { invalidate: pipelinesChanged });

export const useCreateCustomField = (opts) =>
  useAction(api.createCustomField, { invalidate: [leadKeys.customFields], success: "Field created.", ...opts });
export const useUpdateCustomField = () =>
  useAction(({ id, ...body }) => api.updateCustomField(id, body), { invalidate: [leadKeys.customFields], success: "Field saved." });
export const useArchiveCustomField = () =>
  useAction(({ id, archived }) => api.archiveCustomField(id, archived), { invalidate: [leadKeys.customFields], success: (r) => r.message });

const leadsChanged = [leadKeys.leads, leadKeys.pipelines];
export const useCreateLead = (opts) =>
  useAction(api.createLead, { invalidate: [...leadsChanged, leadKeys.tags], success: "Lead created.", ...opts });
export const useUpdateLead = () =>
  useAction(({ id, ...body }) => api.updateLead(id, body), { invalidate: [...leadsChanged, leadKeys.tags], success: "Lead saved." });
export const useDeleteLead = (opts) =>
  useAction(api.deleteLead, { invalidate: leadsChanged, success: "Lead deleted.", ...opts });
export const useMoveLead = () =>
  useAction(({ id, ...body }) => api.moveLead(id, body), { invalidate: leadsChanged });
export const useAssignLead = () =>
  useAction(({ id, ownerId }) => api.assignLead(id, ownerId), { invalidate: leadsChanged, success: "Owner changed." });
export const useBulkLeads = (opts) =>
  useAction(api.bulkLeads, {
    invalidate: leadsChanged,
    success: (r) => `${r.data.done.length} updated${r.data.failed.length ? `, ${r.data.failed.length} skipped` : ""}.`,
    ...opts,
  });
export const useAddActivity = () =>
  useAction(({ leadId, ...body }) => api.addLeadActivity(leadId, body), {
    invalidate: [leadKeys.leads],
    success: "Added to the timeline.",
  });
export const useUpdateActivity = () =>
  useAction(({ id, ...body }) => api.updateLeadActivity(id, body), { invalidate: [leadKeys.leads] });
export const useDeleteActivity = () => useAction(api.deleteLeadActivity, { invalidate: [leadKeys.leads] });
export const useConvertLead = (opts) =>
  useAction(({ id, ...body }) => api.convertLead(id, body), { invalidate: leadsChanged, ...opts });

export const useCreateForm = (opts) =>
  useAction(api.createForm, { invalidate: [leadKeys.forms], success: "Form created.", ...opts });
export const useUpdateForm = () =>
  useAction(({ id, ...body }) => api.updateForm(id, body), { invalidate: [leadKeys.forms], success: "Form saved." });
export const useDeleteForm = () => useAction(api.deleteForm, { invalidate: [leadKeys.forms], success: "Form deleted." });

const integrationsChanged = [leadKeys.integrations];
export const useCreateWebhookIntegration = (opts) =>
  useAction(api.createWebhookIntegration, { invalidate: integrationsChanged, success: "Integration created.", ...opts });
export const useUpdateIntegration = () =>
  useAction(({ id, ...body }) => api.updateIntegration(id, body), { invalidate: integrationsChanged, success: "Integration saved." });
export const useDisconnectIntegration = () =>
  useAction(api.disconnectIntegration, { invalidate: integrationsChanged, success: "Disconnected." });
export const useRotateToken = () =>
  useAction(api.rotateIntegrationToken, { invalidate: integrationsChanged, success: "Webhook URL changed." });
export const useSyncIntegration = () =>
  useAction(api.syncIntegration, { invalidate: integrationsChanged, success: "Sync started." });
export const useCheckIntegration = () =>
  useAction(api.checkIntegration, { invalidate: integrationsChanged, success: "Connection checked." });
export const useRetryEvent = () =>
  useAction(({ id, eventId }) => api.retryIntegrationEvent(id, eventId), { invalidate: integrationsChanged, success: "Queued for retry." });
export const useFinalizeFacebook = (opts) =>
  useAction(api.finalizeFacebook, { invalidate: integrationsChanged, success: "Facebook connected.", ...opts });
export const useSetPracticeFeature = () =>
  useAction(({ key, ...body }) => api.setPracticeFeature(key, body), {
    invalidate: [leadKeys.features, ["integration-providers"]],
    success: "Add-on updated.",
  });
export const useUploadLeadImport = (opts) => useAction(api.uploadLeadImport, { invalidate: [leadKeys.imports], ...opts });
export const useImportGoogleSheet = (opts) => useAction(api.importGoogleSheet, { invalidate: [leadKeys.imports], ...opts });
export const useDryRunLeadImport = (opts) => useAction(({ id, ...body }) => api.dryRunLeadImport(id, body), opts);
export const useStartLeadImport = (opts) =>
  useAction(({ id, ...body }) => api.startLeadImport(id, body), {
    invalidate: [leadKeys.imports, leadKeys.leads],
    success: "Import started.",
    ...opts,
  });
export const useCancelLeadImport = (opts) =>
  useAction(api.cancelLeadImport, { invalidate: [leadKeys.imports], success: "Import cancelled.", ...opts });
export const useRetryJob = () => useAction(api.retryJob, { invalidate: [leadKeys.jobs], success: "Queued for retry." });
