import http from "@/utils/http";

// WhatsApp Cloud API module. Every function returns the response body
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

export const getWhatsappSettings = () => http().get("/whatsapp/settings");
export const saveWhatsappSettings = (data) => http().put("/whatsapp/settings", data);
export const disconnectWhatsapp = () => http().delete("/whatsapp/settings");

export const getWhatsappTemplates = (params) => http().get(`/whatsapp/templates${qs(params)}`);
export const createWhatsappTemplate = (data) => http().post("/whatsapp/templates", data);
export const syncWhatsappTemplates = () => http().post("/whatsapp/templates/sync");
export const deleteWhatsappTemplate = (id) => http().delete(`/whatsapp/templates/${id}`);
export const restoreWhatsappTemplate = (id) => http().post(`/whatsapp/templates/${id}/restore`);

export const getWhatsappConversations = (params) => http().get(`/whatsapp/conversations${qs(params)}`);
export const getWhatsappConversation = (id) => http().get(`/whatsapp/conversations/${id}`);
export const getWhatsappMessages = (id) => http().get(`/whatsapp/conversations/${id}/messages`);
export const sendWhatsappMessage = (id, data) => http().post(`/whatsapp/conversations/${id}/messages`, data);
export const markWhatsappUnread = (id) => http().patch(`/whatsapp/conversations/${id}/unread`);
export const deleteWhatsappConversation = (id) => http().delete(`/whatsapp/conversations/${id}`);
export const startWhatsappConversation = (data) => http().post("/whatsapp/conversations/start", data);
export const ensureWhatsappConversation = (data) => http().post("/whatsapp/conversations/ensure", data);
export const getLeadWhatsappConversation = (leadId) => http().get(`/whatsapp/leads/${leadId}/conversation`);

export const getWhatsappCampaigns = (params) => http().get(`/whatsapp/campaigns${qs(params)}`);
export const getWhatsappCampaign = (id, params) => http().get(`/whatsapp/campaigns/${id}${qs(params)}`);
export const createWhatsappCampaign = (data) => http().post("/whatsapp/campaigns", data);
export const startWhatsappCampaign = (id) => http().post(`/whatsapp/campaigns/${id}/start`);
export const retryWhatsappCampaign = (id, data = {}) => http().post(`/whatsapp/campaigns/${id}/retry`, data);
