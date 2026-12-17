import http from "@/utils/http";

// Bulk import from Dentee or any spreadsheet (/v1/data-import).
export const getImportKinds = () => http().get("/data-import/kinds");
export const previewImport = (formData) => http("multipart").post("/data-import/preview", formData, true);
export const runImport = (data) => http().post("/data-import/run", data);
