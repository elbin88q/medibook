import { Link } from "react-router";
import {
  Calendar,
  Users,
  Video,
  Pill,
  FileText,
  ChevronRight,
  Plus,
  CalendarDays,
} from "lucide-react";
import { useDoctorDashboard } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import { useAuth } from "../../context/AuthContext";
import PersonAvatar from "../../components/PersonAvatar";

const QUICK_ACTIONS = [
  { label: "My Schedule", icon: CalendarDays, href: "/doctor-dashboard/schedule", color: "bg-primary text-white hover:bg-blue-700" },
  { label: "Patients", icon: Users, href: "/doctor-dashboard/patients", color: "bg-card border border-border text-foreground hover:bg-muted" },
  { label: "Telehealth", icon: Video, href: "/doctor-dashboard/telehealth", color: "bg-card border border-border text-foreground hover:bg-muted" },
  { label: "Prescriptions", icon: Pill, href: "/doctor-dashboard/prescriptions", color: "bg-card border border-border text-foreground hover:bg-muted" },
];

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-blue-50 text-primary border-blue-200",
  "in-progress": "bg-blue-50 text-primary border-blue-200",
  upcoming: "bg-amber-50 text-amber-700 border-amber-200",
  today: "bg-green-50 text-green-700 border-green-200",
  past: "bg-muted text-foreground border-border",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useDoctorDashboard();

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const todayAppointments = data?.todayAppointments ?? [];
  const weekData = data?.weeklyChart ?? [];
  const stats = data?.stats;

  const firstName = user?.name?.replace(/^Dr\.?\s+/i, "").split(" ")[0] ?? "Doctor";
  const clinic = (user?.doctor as { clinic_name?: string } | undefined)?.clinic_name ?? "Your clinic";

  const STAT_CARDS = [
    {
      label: "Today's Appointments",
      value: String(stats?.todayAppointments ?? todayAppointments.length),
      icon: Calendar,
      color: "bg-blue-50 text-primary border-blue-200",
      iconBg: "bg-primary/10 text-primary",
    },
    {
      label: "Total Patients",
      value: String(stats?.totalPatients ?? 0),
      icon: Users,
      color: "bg-purple-50 text-purple-700 border-purple-200",
      iconBg: "bg-purple-100 text-purple-600",
    },
    {
      label: "Telehealth",
      value: "Inbox",
      icon: Video,
      color: "bg-green-50 text-green-700 border-green-200",
      iconBg: "bg-green-100 text-green-600",
    },
    {
      label: "Prescriptions (Month)",
      value: String(stats?.prescriptionsThisMonth ?? 0),
      icon: Pill,
      color: "bg-amber-50 text-amber-700 border-amber-200",
      iconBg: "bg-amber-100 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Good morning, Dr. {firstName}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{clinic} · your practice overview</p>
        </div>
        <Link
          to="/doctor-dashboard/schedule"
          className="bg-primary text-white font-medium px-5 py-2.5 rounded-lg text-sm hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Manage Schedule
        </Link>
      </div>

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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Today&apos;s Appointments</h2>
              <Link
                to="/doctor-dashboard/appointments"
                className="text-xs text-primary font-medium flex items-center gap-1 hover:gap-1.5 transition-all"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-border">
              {todayAppointments.length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">No appointments scheduled for today.</p>
              ) : (
                todayAppointments.map((appt) => (
                  <div key={appt.id} className="flex items-start gap-4 p-5 hover:bg-muted/50 transition-colors">
                    <PersonAvatar name={appt.patient ?? "Patient"} seed={appt.id} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <p className="font-medium text-foreground text-sm">{appt.patient}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{appt.reason}</p>
                        </div>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_STYLES[appt.status] ?? STATUS_STYLES.today}`}
                        >
                          {appt.status === "in-progress" ? "In progress" : appt.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-2">
                        <span className="text-xs text-muted-foreground">{appt.time}</span>
                        {appt.type?.toLowerCase().includes("telehealth") && (
                          <Link
                            to="/doctor-dashboard/telehealth"
                            className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
                          >
                            <Video className="w-3.5 h-3.5" /> Telehealth
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        <div className="space-y-5">
          <div className="bg-gradient-to-br from-primary to-blue-700 text-white rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Video className="w-5 h-5" />
              <h3 className="font-semibold">Telehealth</h3>
            </div>
            <p className="text-sm text-white/90">Message patients securely after confirmed appointments.</p>
            <Link
              to="/doctor-dashboard/telehealth"
              className="mt-4 block text-center bg-white text-primary font-semibold text-sm py-2 rounded-lg hover:bg-blue-50 transition-colors"
            >
              Open Telehealth
            </Link>
          </div>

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

          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Medical Records</h2>
              <Link to="/doctor-dashboard/records" className="text-xs text-primary font-medium flex items-center gap-1">
                Open <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <p className="px-5 py-4 text-sm text-muted-foreground">
              Add visit notes, prescriptions, and test results for your patients.
            </p>
            <div className="px-5 pb-4">
              <Link
                to="/doctor-dashboard/records"
                className="inline-flex items-center gap-2 text-sm text-primary font-medium hover:underline"
              >
                <FileText className="w-4 h-4" /> View patient records
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
