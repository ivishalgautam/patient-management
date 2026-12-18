"use client";
import { useContext } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/accounts-service";
import { errorMessage } from "@/hooks/use-leads-module";
import { ClinicContext } from "@/providers/clinic-provider";

export const accountKeys = {
  all: ["accounts"],
  categories: ["accounts", "categories"],
  expenses: ["accounts", "expenses"],
  cashBook: ["accounts", "cash-book"],
  invoices: ["accounts", "invoices"],
  invoice: (id) => ["accounts", "invoice", id],
  summary: ["accounts", "summary"],
};

const data = (res) => res?.data;

// The clinic picked in the header; accounts screens follow it.
export function useCurrentClinic() {
  const { clinic, clinics } = useContext(ClinicContext) ?? {};
  return { clinic: clinic?.id ? clinic : null, clinics: clinics ?? [] };
}

function useAction(fn, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      // Any write can change balances and the summary, so refresh it all.
      queryClient.invalidateQueries(accountKeys.all);
      if (success) toast.success(typeof success === "function" ? success(res) : success);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

// reads
export const useExpenseCategories = (params = {}) =>
  useQuery({ queryKey: [...accountKeys.categories, params], queryFn: () => api.getExpenseCategories(params).then(data) });
export const useExpenses = (params, options = {}) =>
  useQuery({ queryKey: [...accountKeys.expenses, params], queryFn: () => api.getExpenses(params), keepPreviousData: true, ...options });
export const useCashBook = (params, options = {}) =>
  useQuery({ queryKey: [...accountKeys.cashBook, params], queryFn: () => api.getCashBook(params).then(data), keepPreviousData: true, ...options });
export const useInvoices = (params, options = {}) =>
  useQuery({ queryKey: [...accountKeys.invoices, params], queryFn: () => api.getInvoices(params), keepPreviousData: true, ...options });
export const useInvoice = (id) => useQuery({ queryKey: accountKeys.invoice(id), queryFn: () => api.getInvoice(id).then(data), enabled: !!id });
export const useAccountsSummary = (params, options = {}) =>
  useQuery({ queryKey: [...accountKeys.summary, params], queryFn: () => api.getAccountsSummary(params).then(data), keepPreviousData: true, ...options });

// writes
export const useCreateExpenseCategory = (opts) => useAction(api.createExpenseCategory, { success: "Category added.", ...opts });
export const useUpdateExpenseCategory = () => useAction(({ id, ...body }) => api.updateExpenseCategory(id, body), { success: "Category saved." });
export const useCreateExpense = (opts) => useAction(api.createExpense, { success: "Expense recorded.", ...opts });
export const useUpdateExpense = (opts) => useAction(({ id, ...body }) => api.updateExpense(id, body), { success: "Expense saved.", ...opts });
export const useDeleteExpense = () => useAction(api.deleteExpense, { success: "Expense deleted." });
export const useCreateCashEntry = (opts) => useAction(api.createCashEntry, { success: "Cash entry recorded.", ...opts });
export const useDeleteCashEntry = () => useAction(api.deleteCashEntry, { success: "Cash entry deleted." });
export const useCreateInvoice = (opts) => useAction(api.createInvoice, { success: (r) => `Invoice ${r.data.number} issued.`, ...opts });
export const useCancelInvoice = (opts) => useAction(({ id, reason }) => api.cancelInvoice(id, reason), { success: "Invoice cancelled.", ...opts });
