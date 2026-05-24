import { useState } from "react";
import { DollarSign, TrendingUp, CreditCard, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAdminRevenue, useMarkInvoicePaid } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";

type InvoiceRow = {
  id: number;
  invoiceNumber: string;
  patient: string;
  doctor: string;
  amount: number;
  type: string;
  status: string;
  issuedAt: string;
  appointmentDate?: string;
};

export default function AdminRevenue() {
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "pending">("all");
  const { data, isLoading, isError, refetch } = useAdminRevenue();
  const markPaid = useMarkInvoicePaid();

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const monthly = data?.monthly ?? [];
  const monthlyChart = monthly.map((m) => ({
    month: m.month,
    private: Number(m.private),
    bulkBilling: Number(m.bulk),
    total: Number(m.private) + Number(m.bulk),
  }));
  const doctorRevenue = data?.byDoctor ?? [];
  const cards = data?.cards;
  const invoices = (data?.invoices ?? []).filter((inv) => {
    if (statusFilter === "all") return true;
    return inv.status === statusFilter;
  });

  const paidTotal = Number(cards?.paid ?? 0);
  const pendingTotal = Number(cards?.pending ?? 0);
  const privateTotal = Number(cards?.private ?? 0);
  const bulkTotal = Number(cards?.bulk ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Revenue</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Financial overview and billing breakdown</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Total collected (paid)", value: `$${paidTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: DollarSign, color: "text-green-600" },
          { label: "Pending payments", value: `$${pendingTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: Clock, color: "text-amber-600" },
          { label: "Private billings", value: `$${privateTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: CreditCard, color: "text-purple-600" },
          { label: "Bulk billing (Medicare)", value: `$${bulkTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: TrendingUp, color: "text-primary" },
        ].map((card) => (
          <div key={card.label} className="bg-card border border-border rounded-xl p-5 shadow-sm">
            <div className={`w-9 h-9 rounded-lg bg-muted flex items-center justify-center mb-3`}>
              <card.icon className={`w-4 h-4 ${card.color}`} />
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-card border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-foreground mb-5">Monthly revenue (6 months)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyChart} barSize={22}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} width={50} />
              <Tooltip
                formatter={(v: number, n: string) => [
                  `$${v.toLocaleString()}`,
                  n === "bulkBilling" ? "Bulk" : "Private",
                ]}
              />
              <Bar dataKey="private" fill="#1A73E8" radius={[4, 4, 0, 0]} name="private" />
              <Bar dataKey="bulkBilling" fill="#2E7D32" radius={[4, 4, 0, 0]} name="bulkBilling" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-foreground mb-4">By doctor</h2>
          <div className="space-y-3 max-h-[220px] overflow-y-auto">
            {doctorRevenue.length === 0 ? (
              <p className="text-sm text-muted-foreground">No billing data yet.</p>
            ) : (
              doctorRevenue.map((doc) => (
                <div key={doc.doctor} className="text-sm border-b border-border pb-2 last:border-0">
                  <p className="font-medium text-foreground">{doc.doctor}</p>
                  <p className="text-muted-foreground text-xs">
                    Collected {doc.revenue}
                    {doc.pending !== "$0.00" && <> · Pending {doc.pending}</>}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-foreground">All invoices</h2>
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(["all", "paid", "pending"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                  statusFilter === s ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Invoice", "Patient", "Doctor", "Type", "Amount", "Status", "Issued", "Action"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3">{inv.patient}</td>
                  <td className="px-4 py-3 text-muted-foreground">{inv.doctor}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        inv.type === "bulk"
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-purple-50 text-purple-700 border border-purple-200"
                      }`}
                    >
                      {inv.type === "bulk" ? "Bulk" : "Private"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {inv.type === "bulk" ? (
                      <span className="text-green-700">Bulk Billing</span>
                    ) : (
                      `$${Number(inv.amount).toFixed(2)}`
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {inv.status === "paid" ? (
                      <span className="inline-flex items-center gap-1 text-xs text-green-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                      </span>
                    ) : (
                      <span className="text-xs text-amber-700 font-medium">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{inv.issuedAt}</td>
                  <td className="px-4 py-3">
                    {inv.status === "pending" ? (
                      <button
                        type="button"
                        disabled={markPaid.isPending}
                        onClick={() => markPaid.mutate(inv.id)}
                        className="text-xs font-medium bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        {markPaid.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                        Mark paid
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {invoices.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-10">No invoices in this filter.</p>
          )}
        </div>
      </div>
    </div>
  );
}
