import { useState } from "react";
import { Link } from "react-router";
import { Calendar, Clock, Video, Plus, ChevronRight, X, RefreshCw, FileText } from "lucide-react";
import { useAppointments } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import PersonAvatar from "../../components/PersonAvatar";
import RescheduleAppointmentModal from "../../components/RescheduleAppointmentModal";
import { formatAppointmentDate, formatAppointmentType, isTelehealthType } from "../../lib/appointmentFormat";

type Tab = "upcoming" | "past" | "cancelled";

const STATUS_BADGE: Record<string, string> = {
  upcoming: "bg-green-50 text-green-700 border-green-200",
  today: "bg-green-50 text-green-700 border-green-200",
  confirmed: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-blue-50 text-primary border-blue-200",
  past: "bg-muted text-foreground border-border",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

type AppointmentRow = {
  id: number;
  reference?: string;
  doctorId: number;
  doctor: string;
  doctorInitials?: string;
  date: string;
  dateLabel?: string;
  time: string;
  type: string;
  status: string;
  fee?: number;
  meetingLink?: string | null;
  meetingPlatform?: string | null;
};

export default function DashboardAppointments() {
  const [activeTab, setActiveTab] = useState<Tab>("upcoming");
  const { data, isLoading, isError, refetch, updateAppointment } = useAppointments(activeTab);
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentRow | null>(null);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const filtered = (data?.data ?? []) as AppointmentRow[];

  function cancelAppointment(id: number) {
    updateAppointment.mutate({ id, status: "cancelled" });
  }

  function confirmReschedule(date: string, time: string) {
    if (!rescheduleTarget) return;
    setRescheduleError(null);
    updateAppointment.mutate(
      { id: rescheduleTarget.id, date, time },
      {
        onSuccess: () => setRescheduleTarget(null),
        onError: (err: Error) => setRescheduleError(err.message || "Could not reschedule."),
      }
    );
  }

  const counts: Record<Tab, number> = {
    upcoming: data?.counts?.upcoming ?? 0,
    past: data?.counts?.past ?? 0,
    cancelled: data?.counts?.cancelled ?? 0,
  };

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your upcoming, past, and cancelled appointments
          </p>
        </div>
        <Link
          to="/dashboard/find-doctors"
          className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" /> Book New
        </Link>
      </div>

      <div className="flex gap-1 bg-muted rounded-xl p-1">
        {(["upcoming", "past", "cancelled"] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all capitalize ${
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

      <div className="space-y-4">
        {filtered.map((appt) => {
          const dateText = appt.dateLabel ?? formatAppointmentDate(appt.date);
          const typeLabel = formatAppointmentType(appt.type);
          const tele = isTelehealthType(appt.type);

          return (
            <div key={appt.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <div className="p-5">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
                  <PersonAvatar
                    name={appt.doctor ?? "Doctor"}
                    seed={appt.id}
                    size="md"
                    className="shrink-0 !w-14 !h-14"
                  />

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-foreground truncate">{appt.doctor}</h3>
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${
                              STATUS_BADGE[appt.status] ?? STATUS_BADGE.upcoming
                            }`}
                          >
                            {appt.status}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{typeLabel}</p>
                      </div>
                      {appt.fee != null && (
                        <p className="text-sm font-medium text-foreground whitespace-nowrap shrink-0">
                          {appt.fee === 0 ? "Bulk Billing" : `$${appt.fee}`}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="flex items-center gap-2 text-sm bg-muted/40 rounded-lg px-3 py-2.5 min-w-0">
                        <Calendar className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-foreground truncate">{dateText}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm bg-muted/40 rounded-lg px-3 py-2.5">
                        <Clock className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-foreground font-medium whitespace-nowrap">{appt.time}</span>
                      </div>
                    </div>

                    {appt.status === "upcoming" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to={`/dashboard/booking-confirmation/${appt.id}`}
                          className="inline-flex items-center gap-2 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          <FileText className="w-4 h-4" /> Confirmation
                        </Link>
                        {tele && appt.meetingLink && (
                          <a
                            href={appt.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700"
                          >
                            <Video className="w-4 h-4" /> Join Session
                            {appt.meetingPlatform ? ` (${appt.meetingPlatform})` : ""}
                          </a>
                        )}
                        {tele && !appt.meetingLink && (
                          <Link
                            to="/dashboard/telehealth"
                            className="inline-flex items-center gap-2 border border-primary text-primary text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-50"
                          >
                            <Video className="w-4 h-4" /> Awaiting video link
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleError(null);
                            setRescheduleTarget(appt);
                          }}
                          className="inline-flex items-center gap-2 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          <RefreshCw className="w-4 h-4" /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelAppointment(appt.id)}
                          className="inline-flex items-center gap-2 border border-red-200 text-destructive text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-50"
                        >
                          <X className="w-4 h-4" /> Cancel
                        </button>
                      </div>
                    )}

                    {(appt.status === "past" || appt.status === "completed") && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to="/dashboard/find-doctors"
                          className="inline-flex items-center gap-2 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          <RefreshCw className="w-4 h-4" /> Book Again
                        </Link>
                      </div>
                    )}

                    {appt.status === "cancelled" && (
                      <p className="text-sm text-destructive flex flex-wrap items-center gap-2 pt-1">
                        <X className="w-4 h-4 shrink-0" />
                        <span>This appointment was cancelled.</span>
                        <Link to="/dashboard/find-doctors" className="text-primary font-medium hover:underline">
                          Book again
                        </Link>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {rescheduleTarget && (
          <RescheduleAppointmentModal
            open
            onClose={() => {
              setRescheduleTarget(null);
              setRescheduleError(null);
            }}
            doctorId={rescheduleTarget.doctorId}
            doctorName={rescheduleTarget.doctor}
            currentDate={rescheduleTarget.date}
            currentTime={rescheduleTarget.time}
            onConfirm={confirmReschedule}
            isPending={updateAppointment.isPending}
            error={rescheduleError}
          />
        )}

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <Calendar className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No {activeTab} appointments</p>
            {activeTab === "upcoming" && (
              <Link
                to="/dashboard/find-doctors"
                className="inline-flex items-center gap-1 text-sm text-primary font-medium mt-2 hover:underline"
              >
                Book an appointment <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
