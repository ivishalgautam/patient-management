import http from "@/utils/http";

// Accounts & cash module (/v1/accounts). Every function returns the
// response body ({ status, data, meta?, message? }).
const qs = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, value);
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

export const getExpenseCategories = (params) => http().get(`/accounts/expense-categories${qs(params)}`);
export const createExpenseCategory = (data) => http().post("/accounts/expense-categories", data);
export const updateExpenseCategory = (id, data) => http().put(`/accounts/expense-categories/${id}`, data);

export const getExpenses = (params) => http().get(`/accounts/expenses${qs(params)}`);
export const createExpense = (data) => http().post("/accounts/expenses", data);
export const updateExpense = (id, data) => http().put(`/accounts/expenses/${id}`, data);
export const deleteExpense = (id) => http().delete(`/accounts/expenses/${id}`);

export const getCashBook = (params) => http().get(`/accounts/cash-book${qs(params)}`);
export const createCashEntry = (data) => http().post("/accounts/cash-entries", data);
export const deleteCashEntry = (id) => http().delete(`/accounts/cash-entries/${id}`);

export const getInvoices = (params) => http().get(`/accounts/invoices${qs(params)}`);
export const getInvoice = (id) => http().get(`/accounts/invoices/${id}`);
export const createInvoice = (data) => http().post("/accounts/invoices", data);
export const cancelInvoice = (id, reason) => http().post(`/accounts/invoices/${id}/cancel`, { reason });
export const getInvoiceDraft = (treatmentId) => http().get(`/accounts/treatments/${treatmentId}/invoice-draft`);

export const getAccountsSummary = (params) => http().get(`/accounts/summary${qs(params)}`);

// Existing endpoints used by the invoice form.
export const searchClinicPatients = (clinicId, q) => http().get(`/clinic-patients/getByClinicId/${clinicId}${qs({ q, page: 1, limit: 8 })}`);
export const getPatientTreatments = (patientId, clinicId) => http().get(`/treatments/getByPatientAndClinicId/${patientId}/${clinicId}?page=1&limit=50`);
