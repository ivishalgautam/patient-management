"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { errorMessage } from "@/hooks/use-leads-module";
import * as api from "@/services/follow-up-service";

export const useToday = (clinicId) =>
  useQuery({ queryKey: ["follow-ups", "today", clinicId], queryFn: () => api.getToday(clinicId), enabled: !!clinicId, select: (r) => r.data, refetchInterval: 60_000 });

export const useFollowUps = (params, opts = {}) =>
  useQuery({
    queryKey: ["follow-ups", "list", params],
    queryFn: () => api.getFollowUps(Object.fromEntries(Object.entries(params).filter(([, v]) => v))),
    select: (r) => r.data ?? [],
    ...opts,
  });

function useWrite(fn, { onSuccess, quiet } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(["follow-ups"]);
      if (!quiet && res?.message) toast.success(res.message);
      onSuccess?.(res, vars);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export const useCreateFollowUp = (opts) => useWrite(api.createFollowUp, opts);
export const useUpdateFollowUp = (opts) => useWrite(({ id, ...data }) => api.updateFollowUp(id, data), opts);
export const useDeleteFollowUp = (opts) => useWrite(api.deleteFollowUp, opts);

// yyyy-mm-dd, n days from today (local time).
export const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
