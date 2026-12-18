"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import * as api from "@/services/schedule-service";
import { updateBookingStatus } from "@/services/booking-service";
import { errorMessage } from "@/hooks/use-leads-module";

export const scheduleKeys = {
  all: ["schedule"],
  chairs: (clinicId) => ["schedule", "chairs", clinicId],
  day: (clinicId, date) => ["schedule", "day", clinicId, date],
  waiting: ["schedule", "waiting"],
};

const data = (res) => res?.data;

function useAction(fn, { success, onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries(scheduleKeys.all);
      if (success) toast.success(success);
      onSuccess?.(res, vars);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export const useChairs = (clinicId, { includeArchived = false } = {}) =>
  useQuery({
    queryKey: [...scheduleKeys.chairs(clinicId), includeArchived],
    queryFn: () => api.getChairs({ clinic_id: clinicId, include_archived: includeArchived ? "true" : undefined }).then(data),
    enabled: !!clinicId,
  });
// The front desk keeps this open all day, so it refreshes itself.
export const useDayBoard = (clinicId, date) =>
  useQuery({
    queryKey: scheduleKeys.day(clinicId, date),
    queryFn: () => api.getDayBoard({ clinic_id: clinicId, date }).then(data),
    enabled: !!clinicId,
    refetchInterval: 15_000,
    keepPreviousData: true,
  });
export const useWaitingReport = (params, options = {}) =>
  useQuery({ queryKey: [...scheduleKeys.waiting, params], queryFn: () => api.getWaitingReport(params).then(data), keepPreviousData: true, ...options });

export const useCreateChair = (opts) => useAction(api.createChair, { success: "Chair added.", ...opts });
export const useUpdateChair = () => useAction(({ id, ...body }) => api.updateChair(id, body));
export const useAssignChair = () => useAction(({ id, chairId }) => api.assignChair(id, chairId));
export const useCheckIn = () => useAction(api.checkIn, { success: "Checked in." });
export const useSeat = () => useAction(({ id, chairId }) => api.seatPatient(id, chairId));
export const useFinishVisit = () => useAction(api.finishVisit);
export const useUndoStep = () => useAction(api.undoStep, { success: "Undone." });
// Existing appointment completion: opens a treatment for the chosen service.
export const useCompleteAppointment = (opts) =>
  useAction(({ id, serviceId }) => updateBookingStatus(id, { status: "completed", service_id: serviceId }), { success: "Treatment started.", ...opts });
