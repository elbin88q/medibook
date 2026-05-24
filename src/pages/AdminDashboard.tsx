import { useState } from "react";
import { useAdminDashboard } from "../hooks";
import { QueryError, QueryLoading } from "../components/QueryState";
import { Users, DollarSign, Calendar, TrendingUp, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const STATUS_STYLE: Record<string, string> = {
  confirmed: "bg-green-50 text-green-700 border-green-200",
  completed: "bg-blue-50 text-primary border-blue-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};

const LOG_COLORS: Record<string, string> = {
  info: "bg-blue-100 text-primary",
  success: "bg-green-100 text-green-700",
  warning: "bg-amber-100 text-amber-700",
  error: "bg-red-100 text-red-700",
};

type DashboardData = {
  stats: {
    patients: number;
    doctors: number;
    activeDoctors: number;
    appointments: number;
    revenue: number;
  };
  recentActivity: Array<{ id: number; level: string; action: string; actor: string; time: string }>;
  revenueChart: Array<{ month: string; revenue: number; appointments: number }>;
};

export default function AdminDashboard() {
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useAdminDashboard();
  const dashboard = data as DashboardData | undefined;

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const stats = dashboard?.stats;
  const revenueData = dashboard?.revenueChart ?? [];
  const activityLog = dashboard?.recentActivity ?? [];
  const filteredActivity = activityLog.filter(
    (log) =>
      !search ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.actor.toLowerCase().includes(search.toLowerCase())
  );

  const statCards = [
    { label: "Total Revenue", value: `$${Number(stats?.revenue ?? 0).toLocaleString()}`, change: "", icon: DollarSign, color: "text-green-600", bg: "bg-green-50 border-green-200" },
    { label: "Total Appointments", value: String(stats?.appointments ?? 0), change: "", icon: Calendar, color: "text-primary", bg: "bg-blue-50 border-blue-200" },
    { label: "Registered Patients", value: String(stats?.patients ?? 0), change: "", icon: Users, color: "text-purple-600", bg: "bg-purple-50 border-purple-200" },
    { label: "Registered Doctors", value: String(stats?.doctors ?? 0), change: `${stats?.activeDoctors ?? 0} active`, icon: TrendingUp, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Platform overview — {new Date().toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      {/* Revenue stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`bg-card border rounded-xl p-5 ${card.bg}`}>
            <div className="flex items-start justify-between mb-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.bg}`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
              {card.change ? <span className="text-xs font-medium text-green-600">{card.change}</span> : null}
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue chart */}
        <div className="xl:col-span-2 bg-card border border-border rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Revenue & Appointments (6 months)</h2>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={revenueData} barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} width={50} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(value: number, name: string) =>
                  name === "revenue" ? [`$${value.toLocaleString()}`, "Revenue"] : [value, "Appointments"]
                }
                contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }}
              />
              <Bar dataKey="revenue" fill="#1A73E8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="appointments" fill="#1A3A5C" radius={[4, 4, 0, 0]} opacity={0.6} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="w-3 h-3 rounded bg-primary inline-block" />Revenue</span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="w-3 h-3 rounded bg-accent inline-block opacity-60" />Appointments</span>
          </div>
        </div>

      </div>

      {/* Activity log */}
      <div className="grid grid-cols-1 gap-6">
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
            <Clock className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-foreground">System Activity</h2>
          </div>
          <div className="divide-y divide-border">
            {filteredActivity.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No recent activity yet.</p>
            )}
            {filteredActivity.map((log) => (
              <div key={log.id} className="flex gap-3 px-5 py-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${log.level === "success" ? "bg-green-500" : log.level === "error" ? "bg-red-500" : log.level === "warning" ? "bg-amber-500" : "bg-blue-500"}`} />
                <div className="flex-1">
                  <p className="text-sm text-foreground">{log.action}</p>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-xs text-muted-foreground">{log.actor}</p>
                    <p className="text-xs text-muted-foreground">{log.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
