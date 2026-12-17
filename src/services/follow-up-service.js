import http from "@/utils/http";

// Follow-ups and the Today list (/v1/follow-ups). Each returns the body.
export const getToday = (clinicId) => http().get(`/follow-ups/today?clinic_id=${clinicId}`);
export const getFollowUps = (params) => http().get(`/follow-ups?${new URLSearchParams(params)}`);
export const createFollowUp = (data) => http().post("/follow-ups", data);
export const updateFollowUp = (id, data) => http().put(`/follow-ups/${id}`, data);
export const deleteFollowUp = (id) => http().delete(`/follow-ups/${id}`);
