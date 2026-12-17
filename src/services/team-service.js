import http from "@/utils/http";
import config from "@/config";

// Attendance (/v1/attendance) and security (/v1/security).
export const getAttendanceToday = (clinicId) => http().get(`/attendance/today?clinic_id=${clinicId}`);
export const checkIn = (clinicId) => http().post("/attendance/check-in", { clinic_id: clinicId });
export const checkOut = (clinicId) => http().post("/attendance/check-out", { clinic_id: clinicId });
export const getAttendanceMonth = (clinicId, month) => http().get(`/attendance/month?clinic_id=${clinicId}&month=${month}`);
export const setAttendanceDay = (data) => http().put("/attendance/day", data);

export const getSecurity = () => http().get("/security");
export const saveSecurity = (data) => http().put("/security", data);
export const logoutEverywhere = () => http().post("/security/logout-everywhere", {});
export const logoutUser = (userId) => http().post("/security/logout-user", { user_id: userId });
export const getActivity = (params) => http().get(`/security/activity?${new URLSearchParams(Object.entries(params).filter(([, v]) => v))}`);
export const getTeam = () => http().get("/security/team");

// The month sheet as Excel, through the same-origin API proxy.
export async function downloadAttendance(clinicId, month) {
  const res = await fetch(`${config.api_base}/attendance/month?clinic_id=${clinicId}&month=${month}&format=xlsx`, { credentials: "include" });
  if (!res.ok) throw new Error("Download failed.");
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: `attendance-${month}.xlsx` });
  a.click();
  URL.revokeObjectURL(url);
}
