import http from "@/utils/http";

// Extended patient profile and family links (/v1/patient-profile).
export const getPatientProfile = (patientId) => http().get(`/patient-profile/${patientId}`);
export const updatePatientProfile = (patientId, data) => http().put(`/patient-profile/${patientId}`, data);
export const addPatientRelation = (patientId, data) => http().post(`/patient-profile/${patientId}/relations`, data);
export const removePatientRelation = (patientId, relationId) => http().delete(`/patient-profile/${patientId}/relations/${relationId}`);
export const searchPracticePatients = (q) => http().get(`/patient-profile/search?q=${encodeURIComponent(q)}`);
