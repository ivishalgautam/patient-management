import http from "@/utils/http";
import { endpoints } from "@/utils/endpoints";

// Print settings and the patient summary (/v1/print).
export const getPrintSettings = (clinicId) => http().get(`/print/settings?clinic_id=${clinicId}`);
export const savePrintSettings = (data) => http().put("/print/settings", data);
export const getPatientSummary = (patientId, clinicId) => http().get(`/print/patient-summary?patient_id=${patientId}&clinic_id=${clinicId}`);

// Uploads one image; answers its stored path.
export async function uploadImage(file) {
  const form = new FormData();
  form.append("file", file);
  const paths = await http("multipart").post(endpoints.upload, form, true);
  return Array.isArray(paths) ? paths[0] : paths;
}
