import { useState } from "react";
import { Search, Calendar, Filter, MoreVertical, ChevronLeft, ChevronRight, Download, CheckCircle2, XCircle, Clock } from "lucide-react";
import { useAppointments } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import { formatAppointmentDate, formatAppointmentType } from "../../lib/appointmentFormat";

type ApptRow = {
  id: number;
  reference?: string;
  patient?: string;
  doctor?: string;
  date: string;
  dateLabel?: string;
  time: string;
  type: string;
  status: string;
  fee?: number;
  feeLabel?: string;
  paymentLabel?: string;
  isBulkBilling?: boolean;
};

const STATUS_STYLE: Record<string, string> = {
  confirmed: "bg-green-50 text-green-700 border-green-200",
  upcoming: "bg-green-50 text-green-700 border-green-200",
  today: "bg-blue-50 text-primary border-blue-200",
  completed: "bg-blue-50 text-primary border-blue-200",
  past: "bg-muted text-foreground border-border",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  "no-show": "bg-gray-50 text-gray-600 border-gray-200",
};

type StatusFilter = "all" | "confirmed" | "completed" | "cancelled" | "no-show";
type TypeFilter = "all" | "In-Person" | "Telehealth";

export default function AdminAppointments() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const perPage = 7;

  const { data, isLoading, isError, refetch, updateAppointment } = useAppointments(
    statusFilter !== "all" ? statusFilter : undefined,
    true
  );
  const appointments = (data?.data ?? []) as ApptRow[];

  const filtered = appointments.filter((a) => {
    if (typeFilter !== "all" && a.type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !a.patient?.toLowerCase().includes(q) &&
        !a.doctor?.toLowerCase().includes(q) &&
        !a.reference?.toLowerCase().includes(q) &&
        !String(a.id).includes(search)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  function updateStatus(id: number, status: string) {
    updateAppointment.mutate({ id, status });
    setOpenMenu(null);
  }

  const counts = {
    total: appointments.length,
    confirmed: appointments.filter((a) => a.status === "confirmed" || a.status === "upcoming").length,
    completed: appointments.filter((a) => a.status === "completed" || a.status === "past").length,
    cancelled: appointments.filter((a) => a.status === "cancelled").length,
  };

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">All appointments across the platform</p>
        </div>
        <button className="flex items-center gap-2 text-sm font-medium border border-border px-4 py-2 rounded-lg hover:bg-muted transition-colors">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total", value: counts.total, icon: Calendar, color: "text-foreground" },
          { label: "Confirmed", value: counts.confirmed, icon: CheckCircle2, color: "text-green-600" },
          { label: "Completed", value: counts.completed, icon: CheckCircle2, color: "text-primary" },
          { label: "Cancelled", value: counts.cancelled, icon: XCircle, color: "text-destructive" },
        ].map((s) => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters + table */}
      <div className="bg-card border border-border rounded-xl shadow-sm">
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 flex-1 min-w-48">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by patient, doctor, or ID..."
              className="bg-transparent text-sm outline-none placeholder:text-muted-foreground flex-1"
            />
          </div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as StatusFilter); setPage(1); }} className="text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none">
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No-Show</option>
          </select>
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value as TypeFilter); setPage(1); }} className="text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none">
            <option value="all">All Types</option>
            <option value="In-Person">In-Person</option>
            <option value="Telehealth">Telehealth</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Ref ID", "Patient", "Doctor", "Date & Time", "Type", "Fee / Paid", "Status", ""].map((h) => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap first:table-cell">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.map((appt) => (
                <tr key={appt.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3 font-mono text-xs font-medium text-primary whitespace-nowrap">
                    {appt.reference ?? `MBK-${appt.id}`}
                  </td>
                  <td className="px-5 py-3 font-medium text-foreground whitespace-nowrap">{appt.patient}</td>
                  <td className="px-5 py-3 text-muted-foreground whitespace-nowrap">{appt.doctor}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    <p className="whitespace-nowrap">{appt.dateLabel ?? formatAppointmentDate(appt.date)}</p>
                    <p className="text-xs font-medium text-foreground mt-0.5">{appt.time}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${appt.type === "telehealth" || appt.type === "Telehealth" ? "bg-blue-50 text-primary border-blue-200" : "bg-muted text-foreground border-border"}`}>
                      {formatAppointmentType(appt.type)}
                    </span>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <p className="font-medium text-foreground">
                      {appt.feeLabel ??
                        (appt.isBulkBilling || appt.fee == null || Number(appt.fee) <= 0
                          ? "Bulk Billing"
                          : `$${Number(appt.fee).toFixed(2)}`)}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        appt.paymentLabel === "Pending"
                          ? "text-amber-700 font-medium"
                          : "text-green-700"
                      }`}
                    >
                      {appt.paymentLabel ??
                        (appt.isBulkBilling || Number(appt.fee) <= 0 ? "Bulk Billing" : "Pending")}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_STYLE[appt.status]}`}>
                      {appt.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 relative">
                    <button onClick={() => setOpenMenu(openMenu === appt.id ? null : appt.id)} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenu === appt.id && (
                      <>
                      <div
                        className="fixed inset-0 z-10"
                        aria-hidden
                        onClick={() => setOpenMenu(null)}
                      />
                      <div className="absolute right-4 top-10 z-20 bg-card border border-border rounded-xl shadow-lg py-1.5 w-40">
                        <button onClick={() => updateStatus(appt.id, "completed")} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-green-700 hover:bg-muted">
                          <CheckCircle2 className="w-4 h-4" /> Mark Complete
                        </button>
                        <button onClick={() => updateStatus(appt.id, "cancelled")} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-destructive hover:bg-red-50">
                          <XCircle className="w-4 h-4" /> Cancel
                        </button>
                        <button onClick={() => updateStatus(appt.id, "no-show")} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-muted-foreground hover:bg-muted">
                          <Clock className="w-4 h-4" /> No Show
                        </button>
                      </div>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length} appointments
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${p === page ? "bg-primary text-white" : "border border-border hover:bg-muted text-foreground"}`}>{p}</button>
            ))}
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
