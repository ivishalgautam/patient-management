import http from "@/utils/http";
import config from "@/config";

// Clinic reports (/v1/clinic-reports).
const qs = (params) => new URLSearchParams(params).toString();
export const getClinicOverview = (params) => http().get(`/clinic-reports/overview?${qs(params)}`);
export const getReportList = () => http().get("/clinic-reports");
export const getClinicReport = (key, params) => http().get(`/clinic-reports/${key}?${qs(params)}`);

// Downloads the Excel file through the same-origin proxy (session cookie).
export async function downloadClinicReport(key, params) {
  const res = await fetch(`${config.api_base}/clinic-reports/${key}?${qs({ ...params, format: "xlsx" })}`, { credentials: "include" });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? "Download failed.");
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? `${key}.xlsx`;
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
