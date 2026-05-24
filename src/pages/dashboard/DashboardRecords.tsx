import { useState } from "react";
import { FileText, FlaskConical, Pill, ExternalLink, ChevronRight, Search, CalendarDays, X, User, Stethoscope } from "lucide-react";
import { useMedicalRecords } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";

type RecordTab = "all" | "results" | "prescriptions" | "referrals" | "visits";

type MedicalRecordRow = {
  id: number;
  type: string;
  title: string;
  content?: string;
  date: string;
  doctor?: string;
};

const TYPE_STYLE: Record<string, { icon: typeof FileText; iconColor: string; iconBg: string; status: string; label: string }> = {
  result: { icon: FlaskConical, iconColor: "text-purple-600", iconBg: "bg-purple-50 border-purple-200", status: "available", label: "Test result" },
  results: { icon: FlaskConical, iconColor: "text-purple-600", iconBg: "bg-purple-50 border-purple-200", status: "available", label: "Test result" },
  prescription: { icon: Pill, iconColor: "text-green-600", iconBg: "bg-green-50 border-green-200", status: "active", label: "Prescription" },
  prescriptions: { icon: Pill, iconColor: "text-green-600", iconBg: "bg-green-50 border-green-200", status: "active", label: "Prescription" },
  referral: { icon: ExternalLink, iconColor: "text-primary", iconBg: "bg-blue-50 border-blue-200", status: "active", label: "Referral" },
  referrals: { icon: ExternalLink, iconColor: "text-primary", iconBg: "bg-blue-50 border-blue-200", status: "active", label: "Referral" },
  note: { icon: FileText, iconColor: "text-muted-foreground", iconBg: "bg-muted border-border", status: "available", label: "Visit note" },
  visits: { icon: FileText, iconColor: "text-muted-foreground", iconBg: "bg-muted border-border", status: "available", label: "Visit note" },
};

const TABS: { key: RecordTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "all", label: "All Records", icon: FileText },
  { key: "results", label: "Test Results", icon: FlaskConical },
  { key: "prescriptions", label: "Prescriptions", icon: Pill },
  { key: "referrals", label: "Referrals", icon: ExternalLink },
  { key: "visits", label: "Visit Notes", icon: CalendarDays },
];

const STATUS_STYLE: Record<string, string> = {
  available: "bg-green-50 text-green-700 border-green-200",
  dispensed: "bg-blue-50 text-primary border-blue-200",
  active: "bg-amber-50 text-amber-700 border-amber-200",
  expired: "bg-gray-100 text-gray-500 border-gray-200",
};

function tabToApiType(tab: RecordTab): string | undefined {
  if (tab === "all") return undefined;
  if (tab === "visits") return "note";
  if (tab === "results") return "result";
  if (tab === "prescriptions") return "prescription";
  if (tab === "referrals") return "referral";
  return tab;
}

function detailSections(record: MedicalRecordRow): { heading: string; body: string }[] {
  const base = record.content?.trim() || "No additional clinical notes were recorded for this entry.";
  const type = record.type;

  if (type === "prescription") {
    return [
      { heading: "Summary", body: base },
      { heading: "Instructions", body: "Take medications as directed by your GP. Contact your pharmacy for repeats. If you have side effects, book a follow-up via Telehealth or in person." },
      { heading: "Status", body: "This prescription is active on your MediBook record. Present your Medicare card at the pharmacy." },
    ];
  }
  if (type === "result") {
    return [
      { heading: "Result summary", body: base },
      { heading: "Interpretation", body: "Results are reviewed by your treating doctor. Abnormal results may require a follow-up appointment — check Notifications or Telehealth for any message from your clinic." },
      { heading: "Next steps", body: "Discuss results at your next visit or message your doctor through Telehealth if you have questions." },
    ];
  }
  if (type === "referral") {
    return [
      { heading: "Referral details", body: base },
      { heading: "Specialist", body: "Your GP has referred you to a specialist. The specialist clinic will contact you to schedule an appointment." },
      { heading: "Documents", body: "Referral letters are stored securely in MediBook. Bring your Medicare card to the specialist appointment." },
    ];
  }
  return [
    { heading: "Visit summary", body: base },
    { heading: "Care plan", body: "Follow any advice given during your consultation. Book a review appointment if symptoms persist or worsen." },
    { heading: "Record access", body: "Only you and your treating doctors on MediBook can view this note. It is stored in accordance with Australian health record guidelines." },
  ];
}

export default function DashboardRecords() {
  const [activeTab, setActiveTab] = useState<RecordTab>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MedicalRecordRow | null>(null);
  const { data, isLoading, isError, refetch } = useMedicalRecords(tabToApiType(activeTab));
  const records = (data?.data ?? []) as MedicalRecordRow[];

  const filtered = records.filter((r) => {
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !(r.content ?? "").toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const selectedStyle = selected ? (TYPE_STYLE[selected.type] ?? TYPE_STYLE.note) : null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Medical Records</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your test results, prescriptions, referrals, and visit summaries</p>
      </div>

      <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-all">
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search records..."
          className="flex-1 text-sm outline-none bg-transparent placeholder:text-muted-foreground"
        />
      </div>

      <div className="flex gap-1 flex-wrap">
        {TABS.map((tab) => {
          const count = tab.key === "all" ? records.length : records.filter((r) => {
            const api = tabToApiType(tab.key);
            return api ? r.type === api || r.type === tab.key : true;
          }).length;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
                activeTab === tab.key
                  ? "bg-primary text-white border-primary"
                  : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-muted-foreground/30"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${activeTab === tab.key ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {filtered.map((record) => {
          const style = TYPE_STYLE[record.type] ?? TYPE_STYLE.note;
          const Icon = style.icon;
          return (
            <div key={record.id} className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <div className="flex gap-4 p-5">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBg}`}>
                  <Icon className={`w-5 h-5 ${style.iconColor}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <h3 className="font-semibold text-foreground text-sm">{record.title}</h3>
                      <p className="text-xs text-muted-foreground">{style.label} · {record.date}</p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_STYLE[style.status]}`}>
                      {style.status}
                    </span>
                  </div>
                  {record.content && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{record.content}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected(record)}
                    className="flex items-center gap-1.5 text-xs text-primary font-medium mt-3 hover:underline"
                  >
                    <ChevronRight className="w-3.5 h-3.5" /> View details
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <FileText className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No records found</p>
            <p className="text-sm text-muted-foreground mt-1">Records will appear here after your appointments.</p>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center border-t border-border pt-4">
        Your medical records are encrypted and stored securely in Australia. Only you and your treating doctors can access them.
      </p>

      {selected && selectedStyle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelected(null)}>
          <div
            className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 p-5 border-b border-border">
              <div className="flex gap-3">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${selectedStyle.iconBg}`}>
                  <selectedStyle.icon className={`w-5 h-5 ${selectedStyle.iconColor}`} />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground">{selected.title}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{selectedStyle.label} · {selected.date}</p>
                </div>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-muted" aria-label="Close">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-muted/40 rounded-lg p-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>Record ID: MR-{selected.id}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                  <span>{selected.doctor ?? "Your treating GP"}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                  <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                  <span>Recorded on {selected.date}</span>
                </div>
              </div>

              {detailSections(selected).map((section) => (
                <div key={section.heading}>
                  <h3 className="text-sm font-semibold text-foreground mb-1">{section.heading}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{section.body}</p>
                </div>
              ))}
            </div>

            <div className="p-5 border-t border-border">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-full bg-primary text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
