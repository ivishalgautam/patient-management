import http from "@/utils/http";

// Email module (/v1/email): accounts, settings, mailbox, templates,
// campaigns and automation. Every function returns the response body
// ({ status, data, meta?, message? }).
const qs = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, value);
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

// settings & accounts
export const getEmailSettings = () => http().get("/email/settings");
export const saveEmailSettings = (data) => http().put("/email/settings", data);
export const getEmailAccounts = () => http().get("/email/accounts");
export const createEmailAccount = (data) => http().post("/email/accounts", data);
export const updateEmailAccount = ({ id, ...data }) => http().put(`/email/accounts/${id}`, data);
export const testEmailAccount = (id) => http().post(`/email/accounts/${id}/test`);
export const setDefaultEmailAccount = (id) => http().post(`/email/accounts/${id}/default`);
export const deleteEmailAccount = (id) => http().delete(`/email/accounts/${id}`);
export const syncEmail = (accountId) => http().post("/email/accounts/sync", accountId ? { account_id: accountId } : {});

// mailbox
export const getEmailMessages = (params) => http().get(`/email/messages${qs(params)}`);
export const getEmailMessage = (id) => http().get(`/email/messages/${id}`);
export const sendEmail = (data) => http().post("/email/messages", data);
export const replyToEmail = ({ id, ...data }) => http().post(`/email/messages/${id}/reply`, data);
export const moveEmail = ({ id, folder }) => http().post(`/email/messages/${id}/move`, { folder });
export const markEmailRead = ({ id, is_read }) => http().post(`/email/messages/${id}/read`, { is_read });
export const retryEmail = (id) => http().post(`/email/messages/${id}/retry`);
export const deleteEmail = (id) => http().delete(`/email/messages/${id}`);

// templates
export const getEmailTemplateMeta = () => http().get("/email/templates/meta");
export const getEmailTemplates = (params) => http().get(`/email/templates${qs(params)}`);
export const getEmailTemplate = (id) => http().get(`/email/templates/${id}`);
export const createEmailTemplate = (data) => http().post("/email/templates", data);
export const updateEmailTemplate = ({ id, ...data }) => http().put(`/email/templates/${id}`, data);
export const duplicateEmailTemplate = (id) => http().post(`/email/templates/${id}/duplicate`);
export const deleteEmailTemplate = (id) => http().delete(`/email/templates/${id}`);
export const previewEmailTemplate = (id, params) => http().get(`/email/templates/${id}/preview${qs(params)}`);
export const previewEmailDraft = (data) => http().post("/email/templates/preview", data);

// campaigns
export const getEmailCampaigns = () => http().get("/email/campaigns");
export const getEmailCampaign = (id) => http().get(`/email/campaigns/${id}`);
export const createEmailCampaign = (data) => http().post("/email/campaigns", data);
export const updateEmailCampaign = ({ id, ...data }) => http().put(`/email/campaigns/${id}`, data);
export const deleteEmailCampaign = (id) => http().delete(`/email/campaigns/${id}`);
export const previewEmailAudience = (data) => http().post("/email/campaigns/audience", data);
export const uploadEmailRecipients = ({ id, ...data }) => http().post(`/email/campaigns/${id}/recipients`, data);
export const getEmailRecipients = (id, params) => http().get(`/email/campaigns/${id}/recipients${qs(params)}`);
export const sendEmailCampaignNow = (id) => http().post(`/email/campaigns/${id}/send-now`);
export const scheduleEmailCampaign = ({ id, scheduled_at }) => http().post(`/email/campaigns/${id}/schedule`, { scheduled_at });
export const cancelEmailCampaign = (id) => http().post(`/email/campaigns/${id}/cancel`);

// automation
export const getEmailTriggers = () => http().get("/email/automation/triggers");
export const getEmailRules = () => http().get("/email/automation");
export const createEmailRule = (data) => http().post("/email/automation", data);
export const updateEmailRule = ({ id, ...data }) => http().put(`/email/automation/${id}`, data);
export const deleteEmailRule = (id) => http().delete(`/email/automation/${id}`);
export const getEmailRuns = (params) => http().get(`/email/automation/runs${qs(params)}`);
