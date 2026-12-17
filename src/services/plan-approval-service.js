import http from "@/utils/http";

// Treatment plan approval (/v1/plan-approvals, public /v1/public/plan-approvals).
export const getPlanApprovals = (patientId, clinicId) => http().get(`/plan-approvals?patient_id=${patientId}&clinic_id=${clinicId}`);
export const createPlanApproval = (data) => http().post("/plan-approvals", data);
export const emailPlanApproval = (data) => http().post("/plan-approvals/email", data);
export const cancelPlanApproval = (id) => http().delete(`/plan-approvals/${id}`);

export const getPublicPlan = (token) => http().get(`/public/plan-approvals/${token}`);
export const respondPublicPlan = (token, data) => http().post(`/public/plan-approvals/${token}/respond`, data);
