import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPatch } from "../lib/api";

export interface AppointmentRow {
  id: number;
  patient?: string;
  doctor?: string;
  date: string;
  time: string;
  type: string;
  reason?: string;
  status: string;
  fee?: number;
}

export function useAppointments(tab?: string) {
  const q = tab ? `?tab=${tab}` : "";
  return useQuery({
    queryKey: ["appointments", tab],
    queryFn: () => apiGet<{ data: AppointmentRow[] }>(`/appointments${q}`),
  });
}

export function useUpdateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiPatch(`/appointments/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });
}
