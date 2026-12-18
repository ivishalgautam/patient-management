"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { errorMessage } from "@/hooks/use-leads-module";
import * as api from "@/services/medicine-service";

const keys = { medicines: ["medicines"], templates: ["prescription-templates"] };

export const useMedicines = () => useQuery({ queryKey: keys.medicines, queryFn: api.getMedicines, select: (r) => r.data ?? [] });
export const usePrescriptionTemplates = () =>
  useQuery({ queryKey: keys.templates, queryFn: api.getPrescriptionTemplates, select: (r) => r.data ?? [] });

function useWrite(fn, key, { onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(key);
      if (res?.message) toast.success(res.message);
      onSuccess?.(res, vars);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export const useSaveMedicine = (opts) =>
  useWrite(({ id, ...data }) => (id ? api.updateMedicine(id, data) : api.createMedicine(data)), keys.medicines, opts);
export const useDeleteMedicine = (opts) => useWrite(api.deleteMedicine, keys.medicines, opts);
export const useAddCommonMedicines = (opts) => useWrite(api.addCommonMedicines, keys.medicines, opts);
export const useSaveTemplate = (opts) =>
  useWrite(({ id, ...data }) => (id ? api.updatePrescriptionTemplate(id, data) : api.createPrescriptionTemplate(data)), keys.templates, opts);
export const useDeleteTemplate = (opts) => useWrite(api.deletePrescriptionTemplate, keys.templates, opts);
