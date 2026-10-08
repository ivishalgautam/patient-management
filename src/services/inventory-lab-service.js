import http from "@/utils/http";

// Inventory (/v1/inventory) and dental lab (/v1/lab). Each returns the body.
const qs = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    search.set(key, value);
  }
  const s = search.toString();
  return s ? `?${s}` : "";
};

export const getInventoryCategories = () => http().get("/inventory/categories");
export const getSuppliers = (params) => http().get(`/inventory/suppliers${qs(params)}`);
export const createSupplier = (data) => http().post("/inventory/suppliers", data);
export const updateSupplier = (id, data) => http().put(`/inventory/suppliers/${id}`, data);
export const getItems = (params) => http().get(`/inventory/items${qs(params)}`);
export const createItem = (data) => http().post("/inventory/items", data);
export const updateItem = (id, data) => http().put(`/inventory/items/${id}`, data);
export const getMovements = (id) => http().get(`/inventory/items/${id}/movements`);
export const recordMovement = (id, data) => http().post(`/inventory/items/${id}/movements`, data);
export const getInventoryReport = (params) => http().get(`/inventory/report${qs(params)}`);

export const getWorkTypes = () => http().get("/lab/work-types");
export const getLabs = (params) => http().get(`/lab/labs${qs(params)}`);
export const createLab = (data) => http().post("/lab/labs", data);
export const updateLab = (id, data) => http().put(`/lab/labs/${id}`, data);
export const getLabOrders = (params) => http().get(`/lab/orders${qs(params)}`);
export const getLabOrder = (id) => http().get(`/lab/orders/${id}`);
export const createLabOrder = (data) => http().post("/lab/orders", data);
export const updateLabOrder = (id, data) => http().put(`/lab/orders/${id}`, data);
export const changeLabOrderStatus = (id, data) => http().post(`/lab/orders/${id}/status`, data);
export const markLabOrderPaid = (id, data) => http().post(`/lab/orders/${id}/paid`, data);
