import http from "@/utils/http";

// API calls for the Leads module (pipelines, custom fields, tags, leads,
// forms, integrations, background jobs). Every function returns the
// response body ({ status, data, meta?, message? }).
const qs = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, value);
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

// pipelines & stages
export const getPipelines = (params) => http().get(`/pipelines${qs(params)}`);
export const getPipeline = (id) => http().get(`/pipelines/${id}`);
export const createPipeline = (data) => http().post("/pipelines", data);
export const updatePipeline = (id, data) => http().put(`/pipelines/${id}`, data);
export const deletePipeline = (id) => http().delete(`/pipelines/${id}`);
export const setDefaultPipeline = (id) => http().post(`/pipelines/${id}/default`);
export const archivePipeline = (id, archived) =>
  http().post(`/pipelines/${id}/${archived ? "archive" : "unarchive"}`);
export const setPipelineMembers = (id, userIds) => http().put(`/pipelines/${id}/members`, { user_ids: userIds });
export const addStage = (pipelineId, data) => http().post(`/pipelines/${pipelineId}/stages`, data);
export const updateStage = (id, data) => http().put(`/pipeline-stages/${id}`, data);
export const deleteStage = (id) => http().delete(`/pipeline-stages/${id}`);
export const reorderStages = (pipelineId, stageIds) =>
  http().put(`/pipelines/${pipelineId}/stages/reorder`, { stage_ids: stageIds });

// custom fields & tags
export const getCustomFields = (params) => http().get(`/custom-fields${qs(params)}`);
export const createCustomField = (data) => http().post("/custom-fields", data);
export const updateCustomField = (id, data) => http().put(`/custom-fields/${id}`, data);
export const archiveCustomField = (id, archived) =>
  http().post(`/custom-fields/${id}/${archived ? "archive" : "unarchive"}`);
export const getTags = () => http().get("/tags");
export const createTag = (data) => http().post("/tags", data);
export const deleteTag = (id) => http().delete(`/tags/${id}`);

// leads
export const getLeads = (params) => http().get(`/leads${qs(params)}`);
export const getLead = (id) => http().get(`/leads/${id}`);
export const getOwners = () => http().get("/leads/owners");
export const getDueFollowUps = () => http().get("/leads/follow-ups/due");
export const findDuplicateLeads = (params) => http().get(`/leads/duplicates${qs(params)}`);
export const createLead = (data) => http().post("/leads", data);
export const updateLead = (id, data) => http().put(`/leads/${id}`, data);
export const deleteLead = (id) => http().delete(`/leads/${id}`);
export const moveLead = (id, data) => http().post(`/leads/${id}/move`, data);
export const assignLead = (id, ownerId) => http().post(`/leads/${id}/assign`, { owner_id: ownerId });
export const bulkLeads = (data) => http().post("/leads/bulk", data);
export const getLeadTimeline = (id) => http().get(`/leads/${id}/timeline`);
export const addLeadActivity = (id, data) => http().post(`/leads/${id}/activities`, data);
export const updateLeadActivity = (id, data) => http().put(`/lead-activities/${id}`, data);
export const deleteLeadActivity = (id) => http().delete(`/lead-activities/${id}`);
export const getConversionCandidates = (id) => http().get(`/leads/${id}/convert/candidates`);
export const convertLead = (id, data) => http().post(`/leads/${id}/convert`, data);

// forms
export const getForms = () => http().get("/forms");
export const getForm = (id) => http().get(`/forms/${id}`);
export const createForm = (data) => http().post("/forms", data);
export const updateForm = (id, data) => http().put(`/forms/${id}`, data);
export const deleteForm = (id) => http().delete(`/forms/${id}`);
export const getFormSubmissions = (id, params) => http().get(`/forms/${id}/submissions${qs(params)}`);
export const getPublicForm = (slug) => http().get(`/public/forms/${slug}`);
export const submitPublicForm = (slug, data) => http().post(`/public/forms/${slug}/submissions`, data);

// integrations
export const getIntegrationProviders = () => http().get("/integrations/providers");
export const getIntegrations = () => http().get("/integrations");
export const getIntegration = (id) => http().get(`/integrations/${id}`);
export const createWebhookIntegration = (data) => http().post("/integrations", data);
export const updateIntegration = (id, data) => http().put(`/integrations/${id}`, data);
export const disconnectIntegration = (id) => http().delete(`/integrations/${id}`);
export const rotateIntegrationToken = (id) => http().post(`/integrations/${id}/rotate-token`);
export const syncIntegration = (id) => http().post(`/integrations/${id}/sync`);
export const checkIntegration = (id) => http().post(`/integrations/${id}/check`);
export const getIntegrationEvents = (id, params) => http().get(`/integrations/${id}/events${qs(params)}`);
export const retryIntegrationEvent = (id, eventId) => http().post(`/integrations/${id}/events/${eventId}/retry`);
export const startFacebookConnect = () => http().get("/integrations/facebook/oauth/start");
export const getFacebookPages = (session) => http().get(`/integrations/facebook/oauth/pages${qs({ session })}`);
export const getFacebookForms = (session, pageId) =>
  http().get(`/integrations/facebook/oauth/forms${qs({ session, page_id: pageId })}`);
export const finalizeFacebook = (data) => http().post("/integrations/facebook/oauth/finalize", data);

// background jobs
// add-ons and lead imports (Google leads add-on)
export const getPracticeFeatures = () => http().get("/practice-features");
export const setPracticeFeature = (key, data) => http().put(`/practice-features/${key}`, data);
export const getLeadImports = (params) => http().get(`/lead-imports${qs(params)}`);
export const getLeadImport = (id) => http().get(`/lead-imports/${id}`);
export const getLeadImportRows = (id, params) => http().get(`/lead-imports/${id}/rows${qs(params)}`);
export const uploadLeadImport = (formData) => http("multipart").post("/lead-imports/upload", formData, true);
export const importGoogleSheet = (data) => http().post("/lead-imports/sheet", data);
export const dryRunLeadImport = (id, data) => http().post(`/lead-imports/${id}/dry-run`, data);
export const startLeadImport = (id, data) => http().post(`/lead-imports/${id}/start`, data);
export const cancelLeadImport = (id) => http().post(`/lead-imports/${id}/cancel`);
// Plain link: the same-origin proxy sends the session cookie.
export const leadImportErrorsUrl = (id, includeSkipped = false) =>
  `/api/v1/lead-imports/${id}/errors.csv${includeSkipped ? "?include_skipped=true" : ""}`;

// roles & permissions
export const getRoles = () => http().get("/roles");
export const getPermissionCatalogue = () => http().get("/roles/permissions");
export const getRoleMembers = () => http().get("/roles/members");
export const getMyAccess = () => http().get("/roles/mine");
export const createRole = (data) => http().post("/roles", data);
export const updateRole = (id, data) => http().put(`/roles/${id}`, data);
export const deleteRole = (id) => http().delete(`/roles/${id}`);
export const assignRole = (userId, roleId) => http().put(`/roles/members/${userId}`, { role_id: roleId });

// notifications (the signed-in user's own)
export const getNotifications = (params) => http().get(`/notifications${qs(params)}`);
export const getUnreadCount = () => http().get("/notifications/unread-count");
export const markNotificationRead = (id) => http().post(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => http().post("/notifications/read-all");

// CSV export with the list filters. Fetched as a blob so errors (403,
// too many rows) can be shown instead of downloading an error page.
export async function downloadLeadsCsv(params) {
  const res = await fetch(`/api/v1/leads/export${qs(params)}`, { credentials: "include" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? "Export failed.");
  }
  const blob = await res.blob();
  const name = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "leads.csv";
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const getFailedJobs = (params) => http().get(`/jobs/failed${qs(params)}`);
export const retryJob = (id) => http().post(`/jobs/${id}/retry`);
