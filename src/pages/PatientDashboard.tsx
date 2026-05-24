import { Link } from "react-router";
import { Calendar, CheckCircle2, Pill, Video, Clock, MapPin, ChevronRight, Plus, FileText } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { usePatientDashboard } from "../hooks";
import { QueryError, QueryLoading } from "../components/QueryState";
import PersonAvatar from "../components/PersonAvatar";

const QUICK_ACTIONS = [
  { label: "Book Appointment", icon: Plus, href: "/dashboard/find-doctors", color: "bg-primary text-white hover:bg-blue-700" },
  { label: "My Records", icon: FileText, href: "/dashboard/records", color: "bg-card border border-border text-foreground hover:bg-muted" },
  { label: "Telehealth", icon: Video, href: "/dashboard/telehealth", color: "bg-card border border-border text-foreground hover:bg-muted" },
  { label: "Payments", icon: Pill, href: "/dashboard/payments", color: "bg-card border border-border text-foreground hover:bg-muted" },
];

const STATUS_STYLES: Record<string, string> = {
  confirmed: "bg-green-50 text-green-700 border-green-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export default function PatientDashboard() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = usePatientDashboard();

  const STAT_CARDS = [
    { label: "Upcoming Appointments", value: String(data?.stats.upcomingAppointments ?? 0), icon: Calendar, color: "bg-blue-50 text-primary border-blue-200", iconBg: "bg-primary/10 text-primary" },
    { label: "Medical Records", value: String(data?.stats.medicalRecords ?? 0), icon: CheckCircle2, color: "bg-green-50 text-green-700 border-green-200", iconBg: "bg-green-100 text-green-600" },
    { label: "Telehealth", value: "Chat", icon: Video, color: "bg-purple-50 text-purple-700 border-purple-200", iconBg: "bg-purple-100 text-purple-600" },
    { label: "Pending Payments", value: String(data?.stats.pendingPayments ?? 0), icon: Pill, color: "bg-amber-50 text-amber-700 border-amber-200", iconBg: "bg-amber-100 text-amber-600" },
  ];

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const firstName = user?.name?.split(" ")[0] ?? "there";
  const teleAppt = data?.appointments?.find((a) => a.type === "telehealth") as
    | { doctor?: string; date?: string; time?: string; meetingLink?: string | null }
    | undefined;

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Good morning, {firstName}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Here's your health summary for today, Wednesday 22 May 2026</p>
        </div>
        <Link
          to="/dashboard/find-doctors"
          className="bg-primary text-white font-medium px-5 py-2.5 rounded-lg text-sm hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Book Appointment
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => (
          <div key={card.label} className={`bg-card border rounded-xl p-5 ${card.color}`}>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${card.iconBg}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs mt-0.5 font-medium">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Appointments table */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Upcoming Appointments</h2>
              <Link to="/dashboard/appointments" className="text-xs text-primary font-medium flex items-center gap-1 hover:gap-1.5 transition-all">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-border">
              {(data?.appointments ?? []).map((appt) => (
                <div key={appt.id} className="flex items-start gap-4 p-5 hover:bg-muted/50 transition-colors">
                  <PersonAvatar name={appt.doctor ?? "Doctor"} seed={appt.id} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="font-medium text-foreground text-sm">{appt.doctor}</p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLES[appt.status] ?? STATUS_STYLES.confirmed}`}>
                        {appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 mt-2">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3.5 h-3.5" />
                        {appt.date}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        {appt.time}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        {appt.type === "telehealth" ? <Video className="w-3.5 h-3.5 text-primary" /> : <MapPin className="w-3.5 h-3.5" />}
                        {appt.type === "telehealth" ? (
                          <Link to="/dashboard/telehealth" className="text-primary font-medium hover:underline">Telehealth</Link>
                        ) : (appt.location ?? "Clinic")}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Telehealth next session card */}
          <div className="bg-gradient-to-br from-primary to-blue-700 text-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Video className="w-5 h-5" />
              <h3 className="font-semibold">Upcoming Telehealth</h3>
            </div>
            <p className="text-sm font-semibold">{teleAppt?.doctor ?? "No telehealth booked"}</p>
            <p className="text-xs text-white/70 mt-0.5">
              {teleAppt ? `${teleAppt.date} · ${teleAppt.time}` : "Book a telehealth visit"}
            </p>
            {teleAppt?.meetingLink ? (
              <a
                href={teleAppt.meetingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 block text-center bg-white text-primary font-semibold text-sm py-2 rounded-lg hover:bg-blue-50 transition-colors"
              >
                Join Session
              </a>
            ) : (
              <Link
                to={teleAppt ? "/dashboard/telehealth" : "/dashboard/find-doctors"}
                className="mt-4 block text-center bg-white/90 text-primary font-semibold text-sm py-2 rounded-lg hover:bg-blue-50 transition-colors"
              >
                {teleAppt ? "Awaiting video link" : "Book telehealth"}
              </Link>
            )}
          </div>

          {/* Quick actions */}
          <div className="bg-card border border-border rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-foreground mb-3">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  key={action.label}
                  to={action.href}
                  className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl text-xs font-medium transition-colors ${action.color}`}
                >
                  <action.icon className="w-5 h-5" />
                  {action.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Recent notifications */}
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Notifications</h2>
              <Link to="/dashboard/notifications" className="text-xs text-primary font-medium flex items-center gap-1">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-border px-5 py-4 text-sm text-muted-foreground">
              {(data?.records ?? []).slice(0, 2).map((r) => (
                <p key={r.id} className="py-1">{r.title} — {r.date}</p>
              ))}
              <Link to="/dashboard/notifications" className="text-primary text-xs font-medium">View notifications</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
