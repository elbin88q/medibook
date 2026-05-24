import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/api";
import { localDateKey, sortMessagesChronological } from "../lib/chatFormat";
import { useAuthReady } from "./useAuthReady";

export { useAuthReady } from "./useAuthReady";

export function useDoctors(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["doctors", qs],
    queryFn: () => apiGet<{ data: unknown[]; meta?: unknown }>(`/doctors${qs ? `?${qs}` : ""}`),
  });
}

export function useDoctor(id: string | undefined) {
  return useQuery({
    queryKey: ["doctor", id],
    queryFn: () => apiGet<Record<string, unknown>>(`/doctors/${id}`),
    enabled: !!id,
    staleTime: 0,
  });
}

export function usePatientDashboard() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["patient-dashboard"],
    queryFn: () =>
      apiGet<{
        stats: Record<string, number>;
        appointments: Array<{
          id: number;
          doctor: string;
          date: string;
          time: string;
          type: string;
          status: string;
          location?: string;
        }>;
        records: Array<{ id: number; type: string; title: string; date: string }>;
      }>("/patient/dashboard"),
    enabled: ready,
  });
}

export type DoctorDashboardData = {
  todayAppointments: Array<{
    id: number;
    patient: string;
    patientInitials?: string;
    time: string;
    type: string;
    reason: string;
    status: string;
  }>;
  weeklyChart: Array<{ day: string; appointments: number }>;
  stats: {
    todayAppointments?: number;
    totalPatients?: number;
    unreadMessages?: number;
    prescriptionsThisMonth?: number;
  };
};

export function useDoctorDashboard() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["doctor-dashboard"],
    queryFn: () => apiGet<DoctorDashboardData>("/doctor/dashboard"),
    enabled: ready,
  });
}

export function useAdminDashboard() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => apiGet("/admin/dashboard"),
    enabled: ready,
  });
}

export type AdminAnalyticsData = {
  bookingsTrend: Array<{ label: string; bookings: number; inPerson?: number; telehealth?: number }>;
  byDayOfWeek: Array<{ day: string; appts: number }>;
  consultationTypes: Array<{ name: string; value: number }>;
  topDoctors: Array<{ name: string; appointments: number; rating: number; revenue: string; satisfaction: string }>;
  stats: {
    totalBookings?: number;
    newPatients?: number;
    avgRating?: string | number;
    telehealthRate?: number;
  };
};

export function useAdminAnalytics(range: "7w" | "3m" | "12m" = "3m") {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["admin-analytics", range],
    queryFn: () => apiGet<AdminAnalyticsData>(`/admin/analytics?range=${range}`),
    enabled: ready,
  });
}

export type AdminRevenueData = {
  monthly: Array<{ month: string; private: number; bulk: number }>;
  byDoctor: Array<{
    doctor: string;
    appointments: number;
    private: number;
    bulkBilling: number;
    revenue: string;
    pending: string;
    avg: string;
  }>;
  cards: {
    total?: number;
    paid?: number;
    pending?: number;
    private?: number;
    bulk?: number;
    bulkCount?: number;
  };
  invoices: Array<{
    id: number;
    invoiceNumber: string;
    patient: string;
    doctor: string;
    amount: number;
    type: string;
    status: string;
    issuedAt: string;
    appointmentDate?: string;
  }>;
};

export function useAdminRevenue() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["admin-revenue"],
    queryFn: () => apiGet<AdminRevenueData>("/admin/revenue"),
    enabled: ready,
  });
}

export function useMarkInvoicePaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiPatch(`/admin/invoices/${id}/paid`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-revenue"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      qc.invalidateQueries({ queryKey: ["admin-logs"] });
      qc.invalidateQueries({ queryKey: ["admin-nav-badges"] });
    },
  });
}

export function useAdminLogs(level?: string) {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["admin-logs", level],
    queryFn: () =>
      apiGet<{ data: unknown[]; counts?: Record<string, number> }>(
        `/admin/logs${level && level !== "all" ? `?level=${level}` : ""}`
      ),
    enabled: ready,
  });
}

export function useAdminApprovals() {
  const qc = useQueryClient();
  const ready = useAuthReady();
  const query = useQuery({
    queryKey: ["admin-approvals"],
    queryFn: () => apiGet<{ data: unknown[] }>("/admin/approvals"),
    enabled: ready,
  });
  const approveDoctor = useMutation({
    mutationFn: ({ id, status, notes }: { id: number; status: string; notes?: string }) =>
      apiPatch(`/admin/approvals/${id}`, { status, notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-approvals"] });
      qc.invalidateQueries({ queryKey: ["admin-application-history"] });
      qc.invalidateQueries({ queryKey: ["admin-logs"] });
      qc.invalidateQueries({ queryKey: ["admin-nav-badges"] });
    },
  });
  const approvePatient = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiPatch(`/admin/approvals/patient/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-approvals"] });
      qc.invalidateQueries({ queryKey: ["admin-nav-badges"] });
    },
  });
  return { ...query, approveDoctor, approvePatient };
}

export function useAdminApplicationHistory(status: string = "all") {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["admin-application-history", status],
    queryFn: () => {
      const p = status !== "all" ? `?status=${status}` : "";
      return apiGet<{ data: unknown[] }>(`/admin/applications/history${p}`);
    },
    enabled: ready,
  });
}

export function useAdminStartMessage() {
  return useMutation({
    mutationFn: (body: { receiver_type: "patient" | "doctor"; receiver_id: number; text?: string }) =>
      apiPost<{ conversation_id: number }>("/admin/messages/start", body),
  });
}

export function useAdminUsers(role?: string, status?: string) {
  const qc = useQueryClient();
  const ready = useAuthReady();
  const p = new URLSearchParams();
  if (role && role !== "all") p.set("role", role);
  if (status && status !== "all") p.set("status", status);
  const query = useQuery({
    queryKey: ["admin-users", role, status],
    queryFn: () => apiGet<{ data: unknown[] }>(`/admin/users?${p}`),
    enabled: ready,
  });
  const updateUser = useMutation({
    mutationFn: ({ id, accountType, status: s }: { id: number; accountType: string; status: string }) =>
      apiPatch(`/admin/users/${id}`, { account_type: accountType, status: s }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
  const removeUser = useMutation({
    mutationFn: ({ id, accountType }: { id: number; accountType: string }) =>
      apiDelete(`/admin/users/${id}?account_type=${accountType}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
  return { ...query, updateUser, removeUser };
}

export function useAppointments(tab?: string, admin = false) {
  const qc = useQueryClient();
  const ready = useAuthReady();
  const path = admin ? "/admin/appointments" : "/appointments";
  const params = new URLSearchParams();
  if (tab) params.set("tab", tab);
  if (!admin) params.set("include_counts", "1");
  const q = params.toString() ? `?${params}` : "";
  const query = useQuery({
    queryKey: ["appointments", tab, admin],
    queryFn: () =>
      apiGet<{
        data: unknown[];
        counts?: { upcoming: number; past: number; cancelled: number; today?: number };
      }>(`${path}${q}`),
    enabled: ready,
  });
  const update = useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      status?: string;
      date?: string;
      time?: string;
      notes?: string;
    }) => apiPatch(`${admin ? "/admin" : ""}/appointments/${id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["appointments"] });
      qc.invalidateQueries({ queryKey: ["schedule"] });
      qc.invalidateQueries({ queryKey: ["doctor"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["patient-dashboard"] });
      qc.invalidateQueries({ queryKey: ["doctor-dashboard"] });
    },
  });
  return { ...query, updateAppointment: update };
}

export type AppointmentDetail = {
  id: number;
  reference: string;
  doctor: string;
  doctorId: number;
  date: string;
  dateLabel?: string;
  time: string;
  type: string;
  status: string;
  fee?: number;
};

export function useAppointmentDetail(id: string | undefined) {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["appointment", id],
    queryFn: () => apiGet<AppointmentDetail>(`/appointments/${id}`),
    enabled: ready && !!id,
  });
}

export function useBookAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      doctor_id: number;
      date: string;
      time: string;
      type: string;
      reason?: string;
    }) => apiPost<AppointmentDetail>("/appointments", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["appointments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["patient-dashboard"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications-unread"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["doctor"] });
      qc.invalidateQueries({ queryKey: ["schedule"] });
    },
  });
}

export function useMedicalRecords(type?: string, patientId?: number) {
  const ready = useAuthReady();
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (patientId) p.set("patient_id", String(patientId));
  return useQuery({
    queryKey: ["medical-records", type, patientId],
    queryFn: () => apiGet<{ data: unknown[] }>(`/medical-records?${p}`),
    enabled: ready,
  });
}

export function useCreateMedicalRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      patient_id: number;
      type: string;
      title: string;
      content?: string;
    }) => apiPost("/medical-records", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["medical-records"] }),
  });
}

export function useUpdateMedicalRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; title?: string; content?: string }) =>
      apiPatch(`/medical-records/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["medical-records"] }),
  });
}

export function usePrescriptions() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["prescriptions"],
    queryFn: () => apiGet<{ data: unknown[] }>("/prescriptions"),
  });
  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => apiPost("/prescriptions", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["prescriptions"] }),
  });
  const patients = useQuery({
    queryKey: ["prescription-patients"],
    queryFn: () => apiGet<{ data: string[] }>("/prescriptions/patients"),
  });
  return { ...query, createPrescription: create, patients };
}

export function useUpdateDoctorPatient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; allergies?: string[]; conditions?: string[] }) =>
      apiPatch<{ message: string; allergies: string[]; conditions: string[] }>(
        `/doctor/patients/${id}`,
        body
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["doctor-patients"] });
    },
  });
}

export function useDoctorPatients(search?: string) {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["doctor-patients", search],
    queryFn: () =>
      apiGet<{ data: unknown[] }>(`/doctor/patients${search ? `?search=${encodeURIComponent(search)}` : ""}`),
    enabled: ready,
  });
}

export function useInvoices() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["invoices"],
    queryFn: () => apiGet<{ data: unknown[] }>("/invoices"),
    enabled: ready,
  });
}

export function useNotifications(type?: string) {
  const qc = useQueryClient();
  const ready = useAuthReady();
  const query = useQuery({
    queryKey: ["notifications", type],
    queryFn: () =>
      apiGet<{ data: unknown[] }>(`/notifications${type && type !== "all" ? `?type=${type}` : ""}`),
    enabled: ready,
  });
  const invalidateNotificationQueries = () => {
    qc.invalidateQueries({ queryKey: ["notifications"] });
    qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    qc.setQueryData(["notifications-unread"], { count: 0 });
  };

  const markRead = useMutation({
    mutationFn: (id: number) => apiPatch(`/notifications/${id}/read`, {}),
    onSuccess: invalidateNotificationQueries,
  });

  const markAllRead = useMutation({
    mutationFn: () => apiPatch<{ message: string; updated?: number }>("/notifications/read-all", {}),
    onSuccess: invalidateNotificationQueries,
  });

  return { ...query, markRead, markAllRead };
}

export function useUnreadNotificationCount() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["notifications-unread"],
    queryFn: () => apiGet<{ count: number }>("/notifications/unread-count"),
    enabled: ready,
    refetchInterval: ready ? 30_000 : false,
  });
}

export function useTelehealthUnreadCount() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["telehealth-unread"],
    queryFn: () => apiGet<{ count: number }>("/conversations/unread-count"),
    enabled: ready,
    refetchInterval: ready ? 30_000 : false,
  });
}

export type AdminNavBadges = {
  users: number;
  approvals: number;
  appointments: number;
  revenue: number;
  logs: number;
};

export function useAdminNavBadges(active = false) {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["admin-nav-badges"],
    queryFn: () => apiGet<{ badges: AdminNavBadges }>("/admin/nav-badges"),
    enabled: ready && active,
    refetchInterval: ready && active ? 45_000 : false,
  });
}

export function useAcknowledgeAdminNavBadge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (section: keyof AdminNavBadges) =>
      apiPost<{ badges: AdminNavBadges }>("/admin/nav-badges/acknowledge", { section }),
    onSuccess: (res) => {
      qc.setQueryData(["admin-nav-badges"], { badges: res.badges });
    },
  });
}

export function useDoctorNavBadges(active = false) {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["doctor-nav-badges"],
    queryFn: () => apiGet<{ badges: { appointments: number } }>("/doctor/nav-badges"),
    enabled: ready && active,
    refetchInterval: ready && active ? 45_000 : false,
  });
}

export function useAcknowledgeDoctorNavBadge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (section: "appointments") =>
      apiPost<{ badges: { appointments: number } }>("/doctor/nav-badges/acknowledge", { section }),
    onSuccess: (res) => {
      qc.setQueryData(["doctor-nav-badges"], { badges: res.badges });
    },
  });
}

export function useConversations() {
  const ready = useAuthReady();
  return useQuery({
    queryKey: ["conversations"],
    queryFn: () => apiGet<{ data: ConversationSummary[] }>("/conversations"),
    enabled: ready,
  });
}

export function useConversationMessages(conversationId: number | null) {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      const res = await apiGet<{ data: MessageRow[] }>(
        `/conversations/${conversationId}/messages`
      );
      return { data: sortMessagesChronological(res.data ?? []) };
    },
    enabled: conversationId != null,
    staleTime: 5_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    placeholderData: undefined,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      conversation_id?: number;
      receiver_type?: string;
      receiver_id?: number;
      text?: string;
      type?: string;
      metadata?: Record<string, unknown>;
    }) =>
      apiPost<{ id: number; conversation_id: number; message?: MessageRow }>(
        "/messages",
        body
      ),
    onMutate: async (vars) => {
      const convId = vars.conversation_id;
      if (!convId || (!vars.text && vars.type !== "invite")) return;

      await qc.cancelQueries({ queryKey: ["messages", convId] });
      const prev = qc.getQueryData<{ data: MessageRow[] }>(["messages", convId]);
      const now = new Date();
      const optimistic: MessageRow = {
        id: -Date.now(),
        from: "self",
        text: vars.text ?? `Video session: ${(vars.metadata as { platform?: string })?.platform ?? "Meeting"}`,
        type: vars.type ?? "text",
        metadata: vars.metadata,
        time: now.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit", hour12: true }),
        sentAt: now.toISOString(),
        dateKey: localDateKey(now),
        dateLabel: now.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
      };
      qc.setQueryData<{ data: MessageRow[] }>(["messages", convId], {
        data: sortMessagesChronological([...(prev?.data ?? []), optimistic]),
      });
      return { prev, convId };
    },
    onSuccess: (data, vars) => {
      const convId = data.conversation_id ?? vars.conversation_id;
      if (!convId || !data.message) return;
      qc.setQueryData<{ data: MessageRow[] }>(["messages", convId], (old) => {
        const kept = (old?.data ?? []).filter((m) => m.id > 0 && m.id !== data.message!.id);
        return { data: sortMessagesChronological([...kept, data.message!]) };
      });
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev && ctx.convId) {
        qc.setQueryData(["messages", ctx.convId], ctx.prev);
      }
    },
    onSettled: (_data, err, vars, ctx) => {
      if (err && ctx?.convId) {
        qc.invalidateQueries({ queryKey: ["messages", ctx.convId] });
      }
      qc.invalidateQueries({ queryKey: ["conversations"] });
      qc.invalidateQueries({ queryKey: ["telehealth-unread"] });
      qc.invalidateQueries({ queryKey: ["notifications-unread"] });
      qc.invalidateQueries({ queryKey: ["doctor-dashboard"] });
      qc.invalidateQueries({ queryKey: ["appointments"] });
      qc.invalidateQueries({ queryKey: ["patient-dashboard"] });
    },
  });
}

export function useSchedule(start?: string, end?: string) {
  const qc = useQueryClient();
  const ready = useAuthReady();
  const p = new URLSearchParams();
  if (start) p.set("start", start);
  if (end) p.set("end", end);
  const query = useQuery({
    queryKey: ["schedule", start, end],
    queryFn: () => apiGet<{ data: ScheduleSlot[] }>(`/schedule?${p}`),
    enabled: ready && !!start && !!end,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const upsert = useMutation({
    mutationFn: (body: { date: string; hour: number; type: "available" | "blocked" }) =>
      apiPost("/schedule", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["doctor"] });
    },
  });
  return { ...query, upsertSlot: upsert };
}

type ProfileUpdateResponse = { message: string; user?: import("../lib/types").AuthUser };

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPatch<ProfileUpdateResponse>("/patient/profile", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient-dashboard"] }),
  });
}

export function useUpdateDoctorProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPatch<ProfileUpdateResponse>("/doctor/profile", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["doctor-dashboard"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["doctor"] });
      qc.invalidateQueries({ queryKey: ["schedule"] });
    },
  });
}

export function useUpdateAdminProfile() {
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPatch<ProfileUpdateResponse>("/admin/profile", body),
  });
}

export type ConversationSummary = {
  id: number;
  name: string;
  role: string;
  initials: string;
  lastMessage: string;
  time: string;
  dateLabel?: string;
  lastMessageAt?: string;
  unread: number;
};

export type MessageRow = {
  id: number;
  sentAt?: string;
  dateKey?: string;
  dateLabel?: string;
  from: string;
  text: string;
  type?: string;
  metadata?: Record<string, unknown>;
  time: string;
};

export type ScheduleSlot = {
  id: number;
  date: string;
  hour: number;
  type: string;
  patient_name?: string;
  reason?: string;
};
