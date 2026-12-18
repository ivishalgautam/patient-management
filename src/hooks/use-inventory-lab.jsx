"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/inventory-lab-service";
import { errorMessage } from "@/hooks/use-leads-module";
import { accountKeys } from "@/hooks/use-accounts";

export const invKeys = { all: ["inventory"], lab: ["lab"] };
const data = (res) => res?.data;

function useAction(fn, root, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(root);
      queryClient.invalidateQueries(accountKeys.all); // purchases / lab bills may add expenses
      if (success) toast.success(success);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

// inventory
export const useInventoryCategories = () =>
  useQuery({ queryKey: [...invKeys.all, "categories"], queryFn: () => api.getInventoryCategories().then(data), staleTime: Infinity });
export const useSuppliers = (params = {}) => useQuery({ queryKey: [...invKeys.all, "suppliers", params], queryFn: () => api.getSuppliers(params).then(data) });
export const useItems = (params, options = {}) =>
  useQuery({ queryKey: [...invKeys.all, "items", params], queryFn: () => api.getItems(params).then(data), keepPreviousData: true, ...options });
export const useMovements = (id) => useQuery({ queryKey: [...invKeys.all, "movements", id], queryFn: () => api.getMovements(id).then(data), enabled: !!id });
export const useInventoryReport = (params, options = {}) =>
  useQuery({ queryKey: [...invKeys.all, "report", params], queryFn: () => api.getInventoryReport(params).then(data), keepPreviousData: true, ...options });

export const useCreateSupplier = (opts) => useAction(api.createSupplier, invKeys.all, { success: "Supplier added.", ...opts });
export const useUpdateSupplier = (opts) => useAction(({ id, ...b }) => api.updateSupplier(id, b), invKeys.all, { success: "Supplier saved.", ...opts });
export const useCreateItem = (opts) => useAction(api.createItem, invKeys.all, { success: "Item added.", ...opts });
export const useUpdateItem = (opts) => useAction(({ id, ...b }) => api.updateItem(id, b), invKeys.all, { success: "Item saved.", ...opts });
export const useRecordMovement = (opts) => useAction(({ id, ...b }) => api.recordMovement(id, b), invKeys.all, { success: "Stock updated.", ...opts });

// lab
export const useWorkTypes = () => useQuery({ queryKey: [...invKeys.lab, "work-types"], queryFn: () => api.getWorkTypes().then(data), staleTime: Infinity });
export const useLabs = (params = {}) => useQuery({ queryKey: [...invKeys.lab, "labs", params], queryFn: () => api.getLabs(params).then(data) });
export const useLabOrders = (params, options = {}) =>
  useQuery({ queryKey: [...invKeys.lab, "orders", params], queryFn: () => api.getLabOrders(params), keepPreviousData: true, ...options });
export const useLabOrder = (id) => useQuery({ queryKey: [...invKeys.lab, "order", id], queryFn: () => api.getLabOrder(id).then(data), enabled: !!id });

export const useCreateLab = (opts) => useAction(api.createLab, invKeys.lab, { success: "Lab added.", ...opts });
export const useUpdateLab = (opts) => useAction(({ id, ...b }) => api.updateLab(id, b), invKeys.lab, { success: "Lab saved.", ...opts });
export const useCreateLabOrder = (opts) => useAction(api.createLabOrder, invKeys.lab, { success: "Lab order created.", ...opts });
export const useUpdateLabOrder = (opts) => useAction(({ id, ...b }) => api.updateLabOrder(id, b), invKeys.lab, { success: "Saved.", ...opts });
export const useChangeLabStatus = (opts) => useAction(({ id, ...b }) => api.changeLabOrderStatus(id, b), invKeys.lab, { success: "Updated.", ...opts });
export const useMarkLabPaid = (opts) => useAction(({ id, ...b }) => api.markLabOrderPaid(id, b), invKeys.lab, { success: "Lab bill marked paid.", ...opts });
