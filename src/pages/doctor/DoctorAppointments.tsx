import { useState } from "react";
import { Link } from "react-router";
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  CheckCircle2,
  XCircle,
  Search,
} from "lucide-react";
import { useAppointments } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import PersonAvatar from "../../components/PersonAvatar";
import {
  formatAppointmentDate,
  formatAppointmentType,
  isTelehealthType,
} from "../../lib/appointmentFormat";

type Tab = "today" | "upcoming" | "past" | "cancelled";

const STATUS_BADGE: Record<string, string> = {
  today: "bg-blue-50 text-primary border-blue-200",
  upcoming: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-blue-50 text-primary border-blue-200",
  past: "bg-muted text-foreground border-border",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

type ApptRow = {
  id: number;
  patient?: string;
  patientInitials?: string;
  date: string;
  dateLabel?: string;
  time: string;
  type: string;
  status: string;
  reason?: string;
  notes?: string;
  fee?: number;
};

export default function DoctorAppointments() {
  const [activeTab, setActiveTab] = useState<Tab>("today");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const { data, isLoading, isError, refetch, updateAppointment } = useAppointments(activeTab);

  const appointments = (data?.data ?? []) as ApptRow[];

  const filtered = appointments.filter((a) => {
    if (search && !a.patient?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const counts: Record<Tab, number> = {
    today: data?.counts?.today ?? 0,
    upcoming: data?.counts?.upcoming ?? 0,
    past: data?.counts?.past ?? 0,
    cancelled: data?.counts?.cancelled ?? 0,
  };

  function markComplete(id: number) {
    updateAppointment.mutate({ id, status: "completed" });
  }

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Today you have {counts.today} appointments scheduled
          </p>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 min-w-[200px]">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patients..."
            className="bg-transparent text-sm outline-none placeholder:text-muted-foreground flex-1 min-w-0"
          />
        </div>
      </div>

      <div className="flex gap-1 bg-muted rounded-xl p-1 overflow-x-auto">
        {(["today", "upcoming", "past", "cancelled"] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 min-w-[5rem] flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium capitalize transition-all whitespace-nowrap ${
              activeTab === tab ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
            <span
              className={`text-xs min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center font-semibold ${
                activeTab === tab ? "bg-primary text-white" : "bg-border text-muted-foreground"
              }`}
            >
              {counts[tab]}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((appt) => {
          const dateText = appt.dateLabel ?? formatAppointmentDate(appt.date);
          const typeLabel = formatAppointmentType(appt.type);
          const tele = isTelehealthType(appt.type);

          return (
            <div key={appt.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <button
                type="button"
                className="w-full text-left p-5 hover:bg-muted/20 transition-colors"
                onClick={() => setExpanded(expanded === appt.id ? null : appt.id)}
              >
                <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
                  <PersonAvatar name={appt.patient ?? "Patient"} seed={appt.id} size="md" className="shrink-0" />

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{appt.patient}</p>
                        {appt.reason && (
                          <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{appt.reason}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-full border capitalize ${
                            STATUS_BADGE[appt.status] ?? STATUS_BADGE.upcoming
                          }`}
                        >
                          {appt.status === "in-progress" ? "In progress" : appt.status}
                        </span>
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-full border inline-flex items-center gap-1 ${
                            tele
                              ? "bg-blue-50 text-primary border-blue-200"
                              : "bg-muted text-foreground border-border"
                          }`}
                        >
                          {tele ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                          {typeLabel}
                        </span>
                        <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                          {appt.fee === 0 || appt.fee == null ? "Bulk Billing" : `$${appt.fee}`}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="flex items-center gap-2 text-sm text-foreground bg-muted/40 rounded-lg px-3 py-2 min-w-0">
                        <Calendar className="w-4 h-4 text-primary shrink-0" />
                        <span className="truncate">{dateText}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-foreground bg-muted/40 rounded-lg px-3 py-2">
                        <Clock className="w-4 h-4 text-primary shrink-0" />
                        <span className="font-medium whitespace-nowrap">{appt.time}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </button>

              {expanded === appt.id && (
                <div className="px-5 pb-5 border-t border-border bg-muted/10">
                  <div className="pt-4 space-y-3">
                    {appt.notes && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                          Clinical Notes
                        </p>
                        <p className="text-sm text-foreground bg-muted rounded-lg px-3 py-2">{appt.notes}</p>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {(appt.status === "today" || appt.status === "upcoming") && (
                        <>
                          {tele && (
                            <Link
                              to="/doctor-dashboard/telehealth"
                              className="inline-flex items-center gap-1.5 bg-primary text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700"
                            >
                              <Video className="w-4 h-4" /> Telehealth
                            </Link>
                          )}
                          {appt.status === "today" && (
                            <button
                              type="button"
                              onClick={() => markComplete(appt.id)}
                              className="inline-flex items-center gap-1.5 bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Mark Complete
                            </button>
                          )}
                          <Link
                            to="/doctor-dashboard/records"
                            className="inline-flex items-center gap-1.5 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted"
                          >
                            Add Notes
                          </Link>
                          <button
                            type="button"
                            onClick={() => updateAppointment.mutate({ id: appt.id, status: "cancelled" })}
                            className="inline-flex items-center gap-1.5 border border-red-200 text-destructive text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4" /> Cancel
                          </button>
                        </>
                      )}
                      {(appt.status === "past" || appt.status === "completed") && (
                        <Link
                          to="/doctor-dashboard/records"
                          className="inline-flex items-center gap-1.5 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          View/Edit Notes
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <Calendar className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No {activeTab} appointments</p>
          </div>
        )}
      </div>
    </div>
  );
}
