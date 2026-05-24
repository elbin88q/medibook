import { useState } from "react";
import { Download, CheckCircle2, Clock, AlertCircle, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { useInvoices } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import { apiDownloadBlob } from "../../lib/api";

type InvoiceRow = {
  id: number;
  invoiceNumber: string;
  amount: number;
  type: string;
  status: string;
  issuedAt: string;
  doctor: string;
  appointmentDate?: string;
};

const STATUS_STYLE: Record<string, string> = {
  paid: "bg-green-50 text-green-700 border-green-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-gray-100 text-gray-500 border-gray-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  paid: CheckCircle2,
  pending: Clock,
  cancelled: AlertCircle,
  failed: AlertCircle,
};

function formatAmount(inv: InvoiceRow): string {
  if (inv.type === "bulk" || inv.amount === 0) return "Bulk Billing";
  return `$${inv.amount.toFixed(2)}`;
}

export default function DashboardPayments() {
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState<number | null>(null);
  const perPage = 8;
  const { data, isLoading, isError, refetch } = useInvoices();
  const invoices = (data?.data ?? []) as InvoiceRow[];

  const payments = invoices.map((inv) => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    date: inv.issuedAt,
    doctor: inv.doctor,
    apptDate: inv.appointmentDate ?? "—",
    type: inv.type === "bulk" ? "Bulk Billing Consultation" : "Private GP Consultation",
    amount: formatAmount(inv),
    amountRaw: inv.amount,
    status: inv.status,
  }));

  const totalPages = Math.max(1, Math.ceil(payments.length / perPage));
  const paginated = payments.slice((page - 1) * perPage, page * perPage);

  const totalPaid = invoices
    .filter((p) => p.status === "paid" && p.type !== "bulk" && p.amount > 0)
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingCount = invoices.filter((p) => p.status === "pending").length;

  async function downloadInvoice(id: number, number: string) {
    setDownloading(id);
    try {
      await apiDownloadBlob(`/invoices/${id}/download`, `${number}.pdf`);
    } catch (err) {
      const msg = (err as { message?: string })?.message ?? "Could not open invoice. Please try again.";
      alert(msg);
    } finally {
      setDownloading(null);
    }
  }

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Payments & invoices</h1>
        <p className="text-sm text-muted-foreground mt-0.5">View and print invoices for your consultations</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <p className="text-xs text-muted-foreground mb-1">Total paid (private)</p>
          <p className="text-2xl font-bold text-foreground">${totalPaid.toFixed(2)}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <p className="text-xs text-muted-foreground mb-1">Pending invoices</p>
          <p className="text-2xl font-bold text-foreground">{pendingCount}</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Invoice history</h2>
        </div>

        {payments.length === 0 ? (
          <p className="px-5 py-12 text-center text-muted-foreground text-sm">No invoices yet. They appear after appointments are billed.</p>
        ) : (
          <div className="divide-y divide-border">
            {paginated.map((payment) => {
              const Icon = STATUS_ICON[payment.status] ?? Clock;
              return (
                <div key={payment.id} className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 transition-colors">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${STATUS_STYLE[payment.status]}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{payment.invoiceNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {payment.doctor} · {payment.apptDate} · Issued {payment.date}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold ${payment.amountRaw === 0 ? "text-green-700" : "text-foreground"}`}>
                      {payment.amount}
                    </p>
                    <span className={`text-xs font-medium px-1.5 py-0.5 rounded border capitalize ${STATUS_STYLE[payment.status]}`}>
                      {payment.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadInvoice(payment.id, payment.invoiceNumber)}
                    disabled={downloading === payment.id}
                    className="ml-2 flex items-center gap-1.5 text-sm font-medium text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-primary/5 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    {downloading === payment.id ? "…" : "Download"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-border">
            <p className="text-sm text-muted-foreground">{payments.length} invoices</p>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
