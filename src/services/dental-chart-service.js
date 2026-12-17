import http from "@/utils/http";

// Full dental chart (/v1/dental-chart). Each returns the body.
export const getDentalCatalog = () => http().get("/dental-chart/catalog");
export const getDentalChart = (patientId) => http().get(`/dental-chart?patient_id=${patientId}`);
export const addDentalFindings = (data) => http().post("/dental-chart", data);
export const updateDentalFinding = (id, data) => http().put(`/dental-chart/${id}`, data);
export const deleteDentalFinding = (id) => http().delete(`/dental-chart/${id}`);
export const createPlanFromFindings = (data) => http().post("/dental-chart/plan", data);

// Periodontal charts (/v1/perio-charts).
export const getPerioCharts = (patientId) => http().get(`/perio-charts?patient_id=${patientId}`);
export const createPerioChart = (data) => http().post("/perio-charts", data);
export const updatePerioChart = (id, data) => http().put(`/perio-charts/${id}`, data);
export const deletePerioChart = (id) => http().delete(`/perio-charts/${id}`);
