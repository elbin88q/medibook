import { useEffect, useState } from "react";
import { Search, ChevronDown, ChevronUp, Plus, Edit2, X } from "lucide-react";
import {
  useDoctorPatients,
  useMedicalRecords,
  useCreateMedicalRecord,
  useUpdateMedicalRecord,
} from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";

type RecordType = "notes" | "results" | "prescriptions" | "referrals";

const AVATAR_COLORS = ["bg-primary", "bg-pink-500", "bg-amber-500", "bg-purple-500"];

function tabToApiType(tab: RecordType): string {
  if (tab === "notes") return "note";
  if (tab === "results") return "result";
  if (tab === "prescriptions") return "prescription";
  return "referral";
}

type RecordRow = { id: number; title: string; content?: string; date: string };

function RecordFormModal({
  open,
  onClose,
  patientId,
  patientName,
  recordType,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  patientId: number;
  patientName: string;
  recordType: RecordType;
  editing: RecordRow | null;
}) {
  const create = useCreateMedicalRecord();
  const update = useUpdateMedicalRecord();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setContent(editing.content ?? "");
    } else {
      setTitle("");
      setContent("");
    }
    setError("");
  }, [open, editing]);

  if (!open) return null;

  const apiType = tabToApiType(recordType);
  const isEdit = !!editing;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    try {
      if (isEdit && editing) {
        await update.mutateAsync({ id: editing.id, title: title.trim(), content: content.trim() || undefined });
      } else {
        await create.mutateAsync({
          patient_id: patientId,
          type: apiType,
          title: title.trim(),
          content: content.trim() || undefined,
        });
      }
      onClose();
    } catch {
      setError("Could not save record. Please try again.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <form
        onSubmit={handleSubmit}
        className="bg-card border border-border rounded-xl shadow-lg w-full max-w-md p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">
            {isEdit ? "Edit" : "Add"} {recordType.slice(0, -1)} — {patientName}
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm"
            placeholder="Record title"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase">Details</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
            placeholder="Clinical notes, results summary, etc."
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={create.isPending || update.isPending}
          className="w-full py-2.5 bg-primary text-white rounded-lg text-sm font-semibold disabled:opacity-50"
        >
          {create.isPending || update.isPending ? "Saving…" : isEdit ? "Update record" : "Add record"}
        </button>
      </form>
    </div>
  );
}

function PatientRecordDetail({
  patientId,
  patientName,
  activeTab,
  onAdd,
  onEdit,
}: {
  patientId: number;
  patientName: string;
  activeTab: RecordType;
  onAdd: () => void;
  onEdit: (r: RecordRow) => void;
}) {
  const { data, isLoading, isError, refetch } = useMedicalRecords(tabToApiType(activeTab), patientId);
  const records = (data?.data ?? []) as RecordRow[];

  if (isLoading) return <QueryLoading rows={2} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (records.length === 0) {
    return (
      <div className="text-center py-4 space-y-3">
        <p className="text-sm text-muted-foreground">No {activeTab} on record</p>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-2 text-sm text-primary font-medium hover:underline"
        >
          <Plus className="w-4 h-4" /> Add {activeTab.slice(0, -1)}
        </button>
      </div>
    );
  }

  return (
    <>
      {records.map((item) => (
        <div key={item.id} className="border border-border rounded-lg p-4">
          <div className="flex items-start justify-between gap-3 flex-wrap mb-2">
            <div>
              <p className="font-semibold text-foreground text-sm">{item.title}</p>
              <p className="text-xs text-muted-foreground">{item.date}</p>
            </div>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Edit record"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </div>
          {item.content && <p className="text-sm text-foreground leading-relaxed">{item.content}</p>}
        </div>
      ))}
      <button
        type="button"
        onClick={onAdd}
        className="flex items-center gap-2 text-sm text-primary font-medium hover:underline"
      >
        <Plus className="w-4 h-4" /> Add {activeTab.slice(0, -1)}
      </button>
    </>
  );
}

export default function DoctorRecords() {
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<RecordType>("notes");
  const [modal, setModal] = useState<{
    patientId: number;
    patientName: string;
    editing: RecordRow | null;
  } | null>(null);

  const { data, isLoading, isError, refetch } = useDoctorPatients(search || undefined);
  const patients = ((data?.data ?? []) as Array<{ id: number; name: string; avatar?: string }>).map((p, i) => ({
    ...p,
    avatar: p.avatar ?? p.name.split(" ").map((n) => n[0]).join("").slice(0, 2),
    avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
  }));

  const filtered = patients.filter(
    (p) => !search || p.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Medical Records</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Clinical notes and records for your patients</p>
      </div>

      <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary/30 shadow-sm">
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patients..."
          className="bg-transparent text-sm outline-none flex-1"
        />
      </div>

      <div className="space-y-2">
        {filtered.map((patient) => {
          const isOpen = expandedId === patient.id;
          return (
            <div key={patient.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center gap-4 p-5 hover:bg-muted/20 transition-colors text-left"
                onClick={() => setExpandedId(isOpen ? null : patient.id)}
              >
                <div
                  className={`w-10 h-10 rounded-full ${patient.avatarColor} flex items-center justify-center text-white text-sm font-semibold shrink-0`}
                >
                  {patient.avatar}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground">{patient.name}</p>
                  <p className="text-xs text-muted-foreground">Patient records</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-border">
                  <div className="flex gap-1 bg-muted p-1 mx-5 mt-4 rounded-xl">
                    {(["notes", "results", "prescriptions", "referrals"] as RecordType[]).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                          activeTab === tab
                            ? "bg-white text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="px-5 py-4 space-y-3">
                    <PatientRecordDetail
                      patientId={patient.id}
                      patientName={patient.name}
                      activeTab={activeTab}
                      onAdd={() =>
                        setModal({ patientId: patient.id, patientName: patient.name, editing: null })
                      }
                      onEdit={(r) =>
                        setModal({ patientId: patient.id, patientName: patient.name, editing: r })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal && (
        <RecordFormModal
          key={`${modal.patientId}-${modal.editing?.id ?? "new"}-${activeTab}`}
          open
          onClose={() => setModal(null)}
          patientId={modal.patientId}
          patientName={modal.patientName}
          recordType={activeTab}
          editing={modal.editing}
        />
      )}
    </div>
  );
}
