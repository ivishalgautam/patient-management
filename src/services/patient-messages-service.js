import http from "@/utils/http";

// Patient messages (/v1/patient-messages). Every function returns the body.
const qs = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, value);
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

export const getMessageSettings = () => http().get("/patient-messages/settings");
export const saveMessageRule = (kind, data) => http().put(`/patient-messages/settings/${kind}`, data);
export const previewMessageRule = (kind) => http().get(`/patient-messages/settings/${kind}/preview`);
export const runMessagesNow = () => http().post("/patient-messages/run-now");

export const countAudience = (audience) => http().post("/patient-messages/audience", audience);
export const getBroadcasts = () => http().get("/patient-messages/broadcasts");
export const createBroadcast = (data) => http().post("/patient-messages/broadcasts", data);
export const startBroadcast = (id) => http().post(`/patient-messages/broadcasts/${id}/start`);

export const getPatientMessages = (params) => http().get(`/patient-messages/messages${qs(params)}`);
export const retryPatientMessages = (data) => http().post("/patient-messages/messages/retry", data);
