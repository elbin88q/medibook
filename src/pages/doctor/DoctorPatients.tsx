import { useState } from "react";
import { Link } from "react-router";
import { Search, ChevronDown, ChevronUp, MessageSquare, FileText, Save, Check } from "lucide-react";
import { useDoctorPatients, useUpdateDoctorPatient } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import PersonAvatar from "../../components/PersonAvatar";
import { apiErrorMessage } from "../../lib/api";

type PatientRow = {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  age?: number | null;
  gender?: string | null;
  bloodType?: string;
  medicare?: string;
  allergies?: string[];
  conditions?: string[];
  visits?: number;
  nextAppointment?: string;
};

function listToText(items: string[] | undefined): string {
  return (items ?? []).filter(Boolean).join(", ");
}

function textToList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatGender(g?: string | null): string {
  if (!g) return "—";
  if (g === "prefer-not") return "Prefer not to say";
  return g.charAt(0).toUpperCase() + g.slice(1);
}

export default function DoctorPatients() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [conditionsText, setConditionsText] = useState("");
  const [allergiesText, setAllergiesText] = useState("");
  const [saveError, setSaveError] = useState("");
  const [savedId, setSavedId] = useState<number | null>(null);

  const { data, isLoading, isError, refetch } = useDoctorPatients(search || undefined);
  const updatePatient = useUpdateDoctorPatient();

  const patients = (data?.data ?? []) as PatientRow[];

  const filtered = patients
    .filter(
      (p) =>
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.conditions ?? []).some((c) => c.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  function startEdit(patient: PatientRow) {
    setEditingId(patient.id);
    setConditionsText(listToText(patient.conditions));
    setAllergiesText(listToText(patient.allergies));
    setSaveError("");
  }

  function saveHealth(patientId: number) {
    setSaveError("");
    updatePatient.mutate(
      {
        id: patientId,
        conditions: textToList(conditionsText),
        allergies: textToList(allergiesText),
      },
      {
        onSuccess: () => {
          setEditingId(null);
          setSavedId(patientId);
          setTimeout(() => setSavedId(null), 2000);
        },
        onError: (err) => {
          setSaveError(apiErrorMessage(err, "Could not save health information."));
        },
      }
    );
  }

  if (isLoading) return <QueryLoading rows={5} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Patients</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{patients.length} patients under your care</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2.5 flex-1 min-w-48 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-all shadow-sm">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or condition..."
            className="bg-transparent text-sm outline-none placeholder:text-muted-foreground flex-1"
          />
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((patient) => {
          const isExpanded = expanded === patient.id;
          const isEditing = editingId === patient.id;

          return (
            <div key={patient.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center gap-4 p-5 hover:bg-muted/20 transition-colors text-left"
                onClick={() => setExpanded(isExpanded ? null : patient.id)}
              >
                <PersonAvatar name={patient.name} seed={patient.id} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-foreground">{patient.name}</p>
                    <span className="text-xs text-muted-foreground">
                      · {patient.age != null ? `${patient.age} yrs` : "Age —"} · {formatGender(patient.gender)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {(patient.conditions ?? []).length > 0 ? (
                      patient.conditions!.map((c) => (
                        <span
                          key={c}
                          className="text-xs bg-muted text-foreground px-2 py-0.5 rounded-full border border-border"
                        >
                          {c}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">No conditions recorded</span>
                    )}
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                )}
              </button>

              {isExpanded && (
                <div className="border-t border-border px-5 pb-5 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                        Contact
                      </p>
                      <p className="text-sm text-foreground">{patient.phone || "—"}</p>
                      <p className="text-sm text-muted-foreground">{patient.email}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                        Health info
                      </p>
                      <p className="text-sm text-foreground">Blood type: {patient.bloodType}</p>
                      <p className="text-sm text-foreground">Medicare: {patient.medicare}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                        Next appointment
                      </p>
                      <p className="text-sm text-foreground">
                        {patient.nextAppointment === "None scheduled"
                          ? "None scheduled"
                          : patient.nextAppointment}
                      </p>
                    </div>
                  </div>

                  <div className="bg-muted/30 border border-border rounded-xl p-4 mb-4 space-y-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Problems & allergies
                    </p>
                    {isEditing ? (
                      <>
                        <div>
                          <label className="block text-sm font-medium mb-1">Medical conditions</label>
                          <input
                            value={conditionsText}
                            onChange={(e) => setConditionsText(e.target.value)}
                            placeholder="e.g. Asthma, Hypertension"
                            className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
                          />
                          <p className="text-xs text-muted-foreground mt-1">Separate with commas</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Allergies</label>
                          <input
                            value={allergiesText}
                            onChange={(e) => setAllergiesText(e.target.value)}
                            placeholder="e.g. Penicillin, Peanuts"
                            className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
                          />
                        </div>
                        {saveError && <p className="text-sm text-red-600">{saveError}</p>}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => saveHealth(patient.id)}
                            disabled={updatePatient.isPending}
                            className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
                          >
                            <Save className="w-4 h-4" />
                            {updatePatient.isPending ? "Saving…" : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="text-sm border border-border px-4 py-2 rounded-lg hover:bg-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Conditions</p>
                          {(patient.conditions ?? []).length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {patient.conditions!.map((c) => (
                                <span
                                  key={c}
                                  className="text-xs bg-muted px-2 py-0.5 rounded-full border border-border"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground">None recorded</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Allergies</p>
                          {(patient.allergies ?? []).length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {patient.allergies!.map((a) => (
                                <span
                                  key={a}
                                  className="text-xs bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full"
                                >
                                  {a}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground">None recorded</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => startEdit(patient)}
                          className="text-sm text-primary font-medium hover:underline"
                        >
                          Edit conditions & allergies
                        </button>
                        {savedId === patient.id && (
                          <p className="text-sm text-green-700 flex items-center gap-1">
                            <Check className="w-4 h-4" /> Saved
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to="/doctor-dashboard/telehealth"
                      className="flex items-center gap-1.5 bg-primary text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4" /> Telehealth
                    </Link>
                    <Link
                      to="/doctor-dashboard/records"
                      className="flex items-center gap-1.5 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted transition-colors"
                    >
                      <FileText className="w-4 h-4" /> View Records
                    </Link>
                    <Link
                      to="/doctor-dashboard/prescriptions"
                      className="flex items-center gap-1.5 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted transition-colors"
                    >
                      <FileText className="w-4 h-4" /> New Prescription
                    </Link>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <Search className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No patients found</p>
          </div>
        )}
      </div>
    </div>
  );
}
