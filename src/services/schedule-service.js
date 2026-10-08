import http from "@/utils/http";

// Chair board (/v1/schedule). Every function returns the response body.
const qs = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, value);
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

export const getChairs = (params) => http().get(`/schedule/chairs${qs(params)}`);
export const createChair = (data) => http().post("/schedule/chairs", data);
export const updateChair = (id, data) => http().put(`/schedule/chairs/${id}`, data);

export const getDayBoard = (params) => http().get(`/schedule/day${qs(params)}`);
export const assignChair = (id, chairId) => http().put(`/schedule/bookings/${id}/chair`, { chair_id: chairId });
export const checkIn = (id) => http().post(`/schedule/bookings/${id}/check-in`);
export const seatPatient = (id, chairId) => http().post(`/schedule/bookings/${id}/seat`, chairId ? { chair_id: chairId } : {});
export const finishVisit = (id) => http().post(`/schedule/bookings/${id}/finish`);
export const undoStep = (id) => http().post(`/schedule/bookings/${id}/undo`);

export const getWaitingReport = (params) => http().get(`/schedule/waiting-report${qs(params)}`);
