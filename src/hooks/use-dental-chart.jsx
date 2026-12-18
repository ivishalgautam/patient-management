"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/dental-chart-service";
import { errorMessage } from "@/hooks/use-leads-module";

export const dentalKeys = { all: ["dental-chart"] };
const data = (res) => res?.data;

function useAction(fn, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(dentalKeys.all);
      if (success) toast.success(success);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export const useDentalCatalog = () =>
  useQuery({ queryKey: [...dentalKeys.all, "catalog"], queryFn: () => api.getDentalCatalog().then(data), staleTime: Infinity });
export const useDentalChart = (patientId) =>
  useQuery({ queryKey: [...dentalKeys.all, patientId], queryFn: () => api.getDentalChart(patientId).then(data), enabled: !!patientId });

export const useAddFindings = (opts) => useAction(api.addDentalFindings, opts);
export const useUpdateFinding = (opts) => useAction(({ id, ...body }) => api.updateDentalFinding(id, body), opts);
export const useCreatePlan = (opts) => useAction(api.createPlanFromFindings, { success: "Added to treatment plan.", ...opts });
export const useDeleteFinding = (opts) => useAction(api.deleteDentalFinding, { success: "Finding deleted.", ...opts });

// periodontal charts
export const perioKeys = { all: ["perio-charts"] };
function usePerioAction(fn, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(perioKeys.all);
      if (success) toast.success(success);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
export const usePerioCharts = (patientId) =>
  useQuery({ queryKey: [...perioKeys.all, patientId], queryFn: () => api.getPerioCharts(patientId).then(data), enabled: !!patientId });
export const useSavePerioChart = (opts) =>
  usePerioAction(({ id, ...body }) => (id ? api.updatePerioChart(id, body) : api.createPerioChart(body)), { success: "Periodontal chart saved.", ...opts });
export const useDeletePerioChart = (opts) => usePerioAction(api.deletePerioChart, { success: "Periodontal chart deleted.", ...opts });
