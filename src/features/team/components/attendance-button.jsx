"use client";
import { useContext } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Clock, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { errorMessage } from "@/hooks/use-leads-module";
import { MainContext } from "@/providers/auth-provider";
import { checkIn, checkOut, getAttendanceToday } from "@/services/team-service";

const time = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

// Header control: Check in, then Check out, then the day's times.
export default function AttendanceButton() {
  const { user } = useContext(MainContext) ?? {};
  const { clinic } = useCurrentClinic();
  const queryClient = useQueryClient();
  const enabled = !!clinic?.id && ["doctor", "staff"].includes(user?.role);
  const key = ["attendance-today", clinic?.id];
  const { data } = useQuery({ queryKey: key, queryFn: () => getAttendanceToday(clinic.id), enabled, select: (r) => r.data, staleTime: 60_000 });
  const mutation = useMutation({
    mutationFn: (fn) => fn(clinic.id),
    onSuccess: (res) => {
      queryClient.setQueryData(key, res);
      toast.success(res.message);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (!enabled || !data) return null;
  const r = data.record;

  if (!r) {
    return (
      <Button size="sm" variant="outline" className="rounded-full" disabled={mutation.isLoading} onClick={() => mutation.mutate(checkIn)}>
        <LogIn /> <span className="hidden lg:inline">Check in</span>
      </Button>
    );
  }
  if (!r.check_out) {
    return (
      <Button
        size="sm"
        variant="outline"
        className="rounded-full"
        disabled={mutation.isLoading}
        title={`Checked in at ${time(r.check_in)}`}
        onClick={() => mutation.mutate(checkOut)}
      >
        <LogOut /> <span className="hidden lg:inline">Check out</span>
        <span className="hidden text-xs text-muted-foreground xl:inline">· in {time(r.check_in)}</span>
      </Button>
    );
  }
  return (
    <span className="hidden items-center gap-1 rounded-full border px-3 py-1.5 text-xs text-muted-foreground lg:inline-flex">
      <Clock className="size-3.5" /> {time(r.check_in)} – {time(r.check_out)}
    </span>
  );
}
