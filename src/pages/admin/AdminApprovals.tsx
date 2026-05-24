import { useState } from "react";
import {
  Shield, CheckCircle2, XCircle, Clock, FileText, ChevronDown, ChevronUp,
  Loader2, History, Filter,
} from "lucide-react";
import { useAdminApprovals, useAdminApplicationHistory } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import { apiOpenBlob, type ApiError } from "../../lib/api";
import DoctorApplicationTimeline, { type ApplicationHistoryEntry } from "../../components/DoctorApplicationTimeline";

type ApplicationRow = {
  id: number;
  type: "patient" | "doctor";
  name: string;
  email?: string;
  specialty: string;
  ahpra?: string | null;
  gender?: "male" | "female";
  female?: boolean;
  status?: string;
  submitted: string;
  updated?: string;
  coverLetter?: string | null;
  adminNotes?: string | null;
  approvedDoctorId?: number | null;
  documents?: { name?: string; url?: string; path?: string }[] | string[];
  history?: ApplicationHistoryEntry[];
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

function rowKey(app: ApplicationRow) {
  return `${app.type}-${app.id}`;
}

export default function AdminApprovals() {
  const [tab, setTab] = useState<"pending" | "history">("pending");
  const [historyFilter, setHistoryFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [openingDoc, setOpeningDoc] = useState<string | null>(null);
  const [docError, setDocError] = useState("");
  const { data, isLoading, isError, refetch, approveDoctor, approvePatient } = useAdminApprovals();
  const historyQuery = useAdminApplicationHistory(historyFilter);

  const pendingApps = (data?.data ?? []) as ApplicationRow[];
  const historyApps = (historyQuery.data?.data ?? []) as ApplicationRow[];

  async function openDocument(url: string, key: string) {
    setDocError("");
    setOpeningDoc(key);
    try {
      await apiOpenBlob(url);
    } catch (err) {
      setDocError((err as ApiError).message || "Could not open document");
    } finally {
      setOpeningDoc(null);
    }
  }

  function handleApprove(app: ApplicationRow) {
    if (app.type === "patient") {
      approvePatient.mutate({ id: app.id, status: "active" });
    } else {
      approveDoctor.mutate({ id: app.id, status: "approved" });
    }
  }

  function handleReject(app: ApplicationRow) {
    if (app.type === "patient") {
      approvePatient.mutate({ id: app.id, status: "rejected" });
    } else {
      approveDoctor.mutate({ id: app.id, status: "rejected" });
    }
  }

  function renderDocuments(app: ApplicationRow) {
    const docs = app.documents ?? [];
    if (!docs.length) return null;

    return (
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Documents</h4>
        <ul className="space-y-1">
          {docs.map((d, i) => {
            const key = `${rowKey(app)}-doc-${i}`;
            const label = typeof d === "string" ? d : (d.name ?? "Document");
            const url = typeof d === "string" ? null : (d.url ?? d.path ?? null);
            return (
              <li key={i} className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary shrink-0" />
                {url ? (
                  <button
                    type="button"
                    onClick={() => openDocument(url, key)}
                    disabled={openingDoc === key}
                    className="text-primary hover:underline disabled:opacity-60 inline-flex items-center gap-1"
                  >
                    {openingDoc === key && <Loader2 className="w-3 h-3 animate-spin" />}
                    {label}
                  </button>
                ) : (
                  <span>{label}</span>
                )}
              </li>
            );
          })}
        </ul>
        {docError && <p className="text-xs text-red-600 mt-2">{docError}</p>}
      </div>
    );
  }

  function renderCard(app: ApplicationRow, showActions: boolean) {
    const key = rowKey(app);
    const isExpanded = expanded === key;
    const docs = app.documents ?? [];
    const isDoctor = app.type === "doctor";

    return (
      <div key={key} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-start gap-4 p-5">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
            {app.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h3 className="font-semibold text-foreground">{app.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {app.type === "patient" ? "Patient registration" : app.specialty}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {app.email} · Submitted {app.submitted}
                  {app.updated && tab === "history" ? ` · Updated ${app.updated}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-xs font-medium px-2.5 py-1 rounded-full border bg-muted text-foreground capitalize">
                  {app.type}
                </span>
                {isDoctor && app.status && (
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-full border capitalize ${
                      STATUS_STYLES[app.status] ?? "bg-muted text-foreground border-border"
                    }`}
                  >
                    {app.status.replace("_", " ")}
                  </span>
                )}
              </div>
            </div>
            {isDoctor && app.gender && (
              <p className="text-xs text-muted-foreground mt-2 flex flex-wrap items-center gap-2">
                <span>
                  <span className="font-medium text-foreground">Gender:</span>{" "}
                  {app.gender === "female" ? "Female" : "Male"}
                </span>
                {app.female && (
                  <span className="text-xs bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full font-medium">
                    Female GP tag
                  </span>
                )}
              </p>
            )}
            {app.ahpra && (
              <p className="text-xs text-muted-foreground mt-2">
                <span className="font-medium text-foreground">AHPRA:</span> {app.ahpra}
              </p>
            )}
            {isDoctor && app.approvedDoctorId && (
              <p className="text-xs text-green-700 mt-1">Linked doctor account #{app.approvedDoctorId}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded(isExpanded ? null : key)}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground shrink-0"
            aria-expanded={isExpanded}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {isExpanded && (
          <div className="px-5 pb-5 border-t border-border pt-4 space-y-4">
            {isDoctor && app.adminNotes && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Admin notes</h4>
                <p className="text-sm text-foreground whitespace-pre-wrap">{app.adminNotes}</p>
              </div>
            )}
            {isDoctor && app.coverLetter && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Cover letter</h4>
                <p className="text-sm text-foreground whitespace-pre-wrap">{app.coverLetter}</p>
              </div>
            )}
            {renderDocuments(app)}
            {isDoctor && app.history && app.history.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Activity history</h4>
                <DoctorApplicationTimeline history={app.history} />
              </div>
            )}
            {showActions && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApprove(app)}
                  disabled={approveDoctor.isPending || approvePatient.isPending}
                  className="flex items-center gap-2 bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleReject(app)}
                  disabled={approveDoctor.isPending || approvePatient.isPending}
                  className="flex items-center gap-2 border border-destructive text-destructive text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-50 disabled:opacity-60"
                >
                  <XCircle className="w-4 h-4" /> {isDoctor ? "Reject application" : "Reject"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const loading = tab === "pending" ? isLoading : historyQuery.isLoading;
  const error = tab === "pending" ? isError : historyQuery.isError;
  const retry = tab === "pending" ? refetch : historyQuery.refetch;

  if (loading) return <QueryLoading rows={6} />;
  if (error) return <QueryError onRetry={() => retry()} />;

  const list = tab === "pending" ? pendingApps : historyApps;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Approvals</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Review pending registrations and browse full doctor application history with admin actions
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-1">
        <button
          type="button"
          onClick={() => { setTab("pending"); setExpanded(null); }}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition-colors ${
            tab === "pending"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending ({pendingApps.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => { setTab("history"); setExpanded(null); }}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition-colors ${
            tab === "history"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <History className="w-4 h-4" />
            Doctor application history
          </span>
        </button>
      </div>

      {tab === "history" && (
        <div className="flex items-center gap-2 max-w-xs">
          <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
          <select
            value={historyFilter}
            onChange={(e) => { setHistoryFilter(e.target.value); setExpanded(null); }}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none focus:ring-2 focus:ring-primary/30 w-full"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      )}

      {tab === "pending" && (
        <div className="grid grid-cols-2 gap-4 max-w-md">
          <div className="border rounded-xl p-4 bg-amber-50 text-amber-700 border-amber-200">
            <Clock className="w-5 h-5 mb-2" />
            <p className="text-2xl font-bold">{pendingApps.length}</p>
            <p className="text-xs font-medium">Pending review</p>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {list.map((app) => renderCard(app, tab === "pending"))}

        {list.length === 0 && (
          <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-xl">
            <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-foreground">
              {tab === "pending" ? "No pending approvals" : "No applications match this filter"}
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
