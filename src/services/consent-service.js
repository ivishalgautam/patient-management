import http from "@/utils/http";

// Consent forms (/v1/consents, public /v1/public/consents).
export const getConsentTemplates = () => http().get("/consents/templates");
export const saveConsentTemplate = ({ id, ...data }) => (id ? http().put(`/consents/templates/${id}`, data) : http().post("/consents/templates", data));
export const deleteConsentTemplate = (id) => http().delete(`/consents/templates/${id}`);

export const getConsents = (patientId) => http().get(`/consents?patient_id=${patientId}`);
export const getConsent = (id) => http().get(`/consents/${id}`);
export const createConsent = (data) => http().post("/consents", data);
export const cancelConsent = (id) => http().delete(`/consents/${id}`);

export const getPublicConsent = (token) => http().get(`/public/consents/${token}`);
export const signPublicConsent = (token, data) => http().post(`/public/consents/${token}/sign`, data);
