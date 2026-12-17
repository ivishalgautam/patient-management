import http from "@/utils/http";

// Medicine list and prescription templates (/v1/medicines). Each returns the body.
export const getMedicines = () => http().get("/medicines");
export const createMedicine = (data) => http().post("/medicines", data);
export const updateMedicine = (id, data) => http().put(`/medicines/${id}`, data);
export const deleteMedicine = (id) => http().delete(`/medicines/${id}`);
export const addCommonMedicines = () => http().post("/medicines/common");

export const getPrescriptionTemplates = () => http().get("/medicines/templates");
export const createPrescriptionTemplate = (data) => http().post("/medicines/templates", data);
export const updatePrescriptionTemplate = (id, data) => http().put(`/medicines/templates/${id}`, data);
export const deletePrescriptionTemplate = (id) => http().delete(`/medicines/templates/${id}`);
