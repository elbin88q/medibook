import { useState } from "react";
import { Search, Plus, Pill, ChevronDown, ChevronUp, X, Check } from "lucide-react";
import { useDoctorPatients, usePrescriptions } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";

type RxRow = {
  id: number;
  patient: string;
  patientId?: number;
  drug: string;
  directions: string;
  repeats: number;
  indication?: string;
  issuedAt: string;
};

const COMMON_DRUGS = ["Perindopril 5mg", "Amlodipine 5mg", "Metformin 500mg", "Atorvastatin 20mg", "Sertraline 50mg", "Salbutamol 100mcg inhaler", "Paracetamol 500mg", "Ibuprofen 400mg", "Omeprazole 20mg"];

export default function DoctorPrescriptions() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [form, setForm] = useState({ patientId: "", drug: "", sig: "", repeats: "5", indication: "" });
  const [submitted, setSubmitted] = useState(false);
  const { data, isLoading, isError, refetch, createPrescription } = usePrescriptions();
  const { data: patientsData } = useDoctorPatients();

  const prescriptions = ((data?.data ?? []) as RxRow[]).map((rx) => ({
    ...rx,
    id: rx.id,
    date: rx.issuedAt,
    sig: rx.directions,
    status: "active",
    age: 0,
  }));
  const patientOptions = (patientsData?.data ?? []) as Array<{ id: number; name: string }>;

  const filtered = prescriptions.filter(
    (rx) => !search || rx.patient.toLowerCase().includes(search.toLowerCase()) || rx.drug.toLowerCase().includes(search.toLowerCase())
  );

  function submit() {
    if (!form.patientId || !form.drug || !form.sig) return;
    createPrescription.mutate(
      {
        patient_id: Number(form.patientId),
        drug: form.drug,
        dose: form.drug,
        directions: form.sig,
        repeats: parseInt(form.repeats, 10) || 0,
        indication: form.indication,
      },
      {
        onSuccess: () => {
          setForm({ patientId: "", drug: "", sig: "", repeats: "5", indication: "" });
          setShowForm(false);
          setSubmitted(true);
          setTimeout(() => setSubmitted(false), 3000);
        },
      }
    );
  }

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Prescriptions</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{prescriptions.filter((r) => r.status === "active").length} active prescriptions</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Prescription
        </button>
      </div>

      {submitted && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm font-medium">
          <Check className="w-4 h-4" /> Prescription issued successfully
        </div>
      )}

      {/* New Prescription Form */}
      {showForm && (
        <div className="bg-card border border-border rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">New Prescription</h2>
            <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Patient *</label>
              <select
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Select patient...</option>
                {patientOptions.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Drug & Dose *</label>
              <input
                value={form.drug}
                onChange={(e) => setForm({ ...form, drug: e.target.value })}
                list="drug-list"
                placeholder="e.g. Metformin 500mg"
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
              <datalist id="drug-list">
                {COMMON_DRUGS.map((d) => <option key={d} value={d} />)}
              </datalist>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Directions (Sig) *</label>
              <input
                value={form.sig}
                onChange={(e) => setForm({ ...form, sig: e.target.value })}
                placeholder="e.g. Once daily with food"
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Repeats</label>
              <input
                type="number"
                value={form.repeats}
                onChange={(e) => setForm({ ...form, repeats: e.target.value })}
                min="0"
                max="12"
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Indication</label>
              <input
                value={form.indication}
                onChange={(e) => setForm({ ...form, indication: e.target.value })}
                placeholder="e.g. Hypertension"
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-5">
            <button onClick={() => setShowForm(false)} className="flex-1 border border-border text-foreground text-sm font-medium py-2.5 rounded-lg hover:bg-muted transition-colors">
              Cancel
            </button>
            <button onClick={submit} disabled={!form.patientId || !form.drug || !form.sig} className="flex-1 bg-primary text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-40">
              Issue Prescription
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-all">
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by patient or drug..."
          className="bg-transparent text-sm outline-none placeholder:text-muted-foreground flex-1"
        />
      </div>

      {/* List */}
      <div className="space-y-2">
        {filtered.map((rx) => {
          const isOpen = expanded === rx.id;
          return (
            <div key={rx.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <button
                className="w-full flex items-center gap-4 p-5 hover:bg-muted/20 transition-colors text-left"
                onClick={() => setExpanded(isOpen ? null : rx.id)}
              >
                <div className="w-9 h-9 bg-green-50 border border-green-200 rounded-full flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4 text-green-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground text-sm">{rx.drug}</p>
                  <p className="text-xs text-muted-foreground">{rx.patient} · {rx.sig}</p>
                </div>
                <div className="text-right shrink-0 hidden sm:block">
                  <p className="text-xs text-muted-foreground">{rx.date}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{rx.repeats} repeats</p>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border shrink-0 ${rx.status === "active" ? "bg-green-50 text-green-700 border-green-200" : "bg-muted text-muted-foreground border-border"}`}>
                  {rx.status}
                </span>
                {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
              </button>
              {isOpen && (
                <div className="border-t border-border px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Rx ID</p><p className="text-foreground">{rx.id}</p></div>
                  <div><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Patient</p><p className="text-foreground">{rx.patient}</p></div>
                  <div><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Indication</p><p className="text-foreground">{rx.indication || "—"}</p></div>
                  <div><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Repeats</p><p className="text-foreground">{rx.repeats}</p></div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <Pill className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No prescriptions found</p>
          </div>
        )}
      </div>
    </div>
  );
}
