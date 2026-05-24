import { useState } from "react";
import { TrendingUp, Users, Calendar, Star } from "lucide-react";
import { useAdminAnalytics } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

const PIE_COLORS = ["#1A73E8", "#2E7D32", "#9C27B0", "#E91E63", "#F57C00"];

type RangeKey = "7w" | "3m" | "12m";

const RANGE_LABELS: Record<RangeKey, string> = {
  "7w": "7 weeks",
  "3m": "3 months",
  "12m": "12 months",
};

export default function AdminAnalytics() {
  const [range, setRange] = useState<RangeKey>("3m");
  const { data, isLoading, isError, refetch, isFetching } = useAdminAnalytics(range);

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const bookingsTrend = data?.bookingsTrend ?? [];
  const byDay = (data?.byDayOfWeek ?? []).map((d) => ({
    day: d.day?.slice(0, 3) ?? d.day,
    appts: d.appts,
  }));
  const consultTypes = (data?.consultationTypes ?? []).map((c, i) => ({
    ...c,
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));
  const topDoctors = data?.topDoctors ?? [];
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Platform performance and booking trends</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(
              [
                ["7w", "7 Weeks"],
                ["3m", "3 Months"],
                ["12m", "12 Months"],
              ] as [RangeKey, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRange(val)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${range === val ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {isFetching && <span className="text-xs text-muted-foreground">Updating…</span>}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Bookings", value: String(stats?.totalBookings ?? 0), change: "", sub: `in selected ${RANGE_LABELS[range]}`, icon: Calendar, color: "text-primary" },
          { label: "New Patients", value: String(stats?.newPatients ?? 0), change: "", sub: `in selected ${RANGE_LABELS[range]}`, icon: Users, color: "text-purple-600" },
          { label: "Avg. Doctor Rating", value: String(stats?.avgRating ?? "—"), change: "", sub: "active doctors", icon: Star, color: "text-amber-500" },
          { label: "Telehealth Rate", value: `${stats?.telehealthRate ?? 0}%`, change: "", sub: "of bookings in range", icon: TrendingUp, color: "text-green-600" },
        ].map((card) => (
          <div key={card.label} className="bg-card border border-border rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between mb-3">
              <card.icon className={`w-5 h-5 ${card.color}`} />
              <span className="text-xs font-medium text-green-600">{card.change}</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{card.label}</p>
            <p className="text-xs text-muted-foreground/70 mt-0.5">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Bookings trend line chart */}
      <div className="bg-card border border-border rounded-xl shadow-sm p-5">
        <h2 className="font-semibold text-foreground mb-5">
          Bookings trend ({RANGE_LABELS[range]})
        </h2>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={bookingsTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} width={35} allowDecimals={false} />
            <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="inPerson" stroke="#1A3A5C" strokeWidth={2} dot={{ r: 3 }} name="In-Person" />
            <Line type="monotone" dataKey="telehealth" stroke="#2E7D32" strokeWidth={2} dot={{ r: 3 }} name="Telehealth" />
            <Line type="monotone" dataKey="bookings" stroke="#1A73E8" strokeWidth={2.5} dot={{ r: 3 }} name="Total" strokeDasharray="4 4" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Day + Specialty charts side by side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-foreground mb-5">Bookings by day of week (in range)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byDay} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} width={35} />
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Bar dataKey="appts" fill="#1A73E8" radius={[4, 4, 0, 0]} name="Appointments" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-foreground mb-5">Consultation type (in range)</h2>
          <div className="flex items-center gap-4">
            <PieChart width={160} height={160}>
              <Pie data={consultTypes} cx={75} cy={75} innerRadius={45} outerRadius={70} dataKey="value" strokeWidth={0}>
                {consultTypes.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
            </PieChart>
            <div className="space-y-3 flex-1">
              {consultTypes.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ background: d.color }} />
                    <span className="text-muted-foreground text-xs">{d.name}</span>
                  </div>
                  <span className="font-semibold text-foreground text-xs">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top doctors table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground">Top Performing Doctors</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Doctor</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Appointments</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Rating</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Revenue</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Satisfaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {topDoctors.map((doc, i) => (
                <tr key={doc.name} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </div>
                      <span className="font-medium text-foreground">{doc.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{doc.appointments}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="font-medium text-foreground">{doc.rating}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{doc.revenue}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted rounded-full h-1.5 max-w-20">
                        <div className="bg-green-500 h-1.5 rounded-full" style={{ width: doc.satisfaction }} />
                      </div>
                      <span className="text-xs text-muted-foreground">{doc.satisfaction}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
