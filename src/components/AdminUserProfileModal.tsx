import { useQuery } from "@tanstack/react-query";
import { X, Loader2 } from "lucide-react";
import { apiGet } from "../lib/api";
import { QueryError } from "./QueryState";

type ProfileTarget = {
  id: number;
  accountType: "patient" | "doctor";
  name: string;
};

function formatList(value: unknown): string {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  return value ? String(value) : "—";
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-sm text-foreground mt-0.5">{value ?? "—"}</p>
    </div>
  );
}

export default function AdminUserProfileModal({
  target,
  onClose,
}: {
  target: ProfileTarget | null;
  onClose: () => void;
}) {
  const profileId = target?.id;
  const accountType = target?.accountType;

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-user-profile", accountType, profileId],
    queryFn: () =>
      accountType === "patient"
        ? apiGet<Record<string, unknown>>(`/patients/${profileId}`)
        : apiGet<Record<string, unknown>>(`/admin/doctors/${profileId}`),
    enabled: !!target && profileId != null,
  });

  if (!target) return null;

  const isPatient = target.accountType === "patient";
  const profileData =
    data && Number(data.id) === target.id ? data : undefined;
  const showLoading = isLoading || (isFetching && !profileData);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">{target.name}</h2>
            <p className="text-xs text-muted-foreground capitalize">{target.accountType} profile</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-muted text-muted-foreground" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {showLoading && (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          )}
          {isError && !showLoading && <QueryError onRetry={() => refetch()} />}
          {profileData && !showLoading && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Email" value={String(profileData.email ?? "—")} />
              <Field label="Phone" value={String(profileData.phone ?? "—")} />
              <Field label="Status" value={<span className="capitalize">{String(profileData.status ?? "—")}</span>} />
              <Field label="Joined" value={String(profileData.joined ?? "—")} />
              <Field label="Appointments" value={String(profileData.appointments ?? 0)} />

              {isPatient ? (
                <>
                  <Field label="Date of birth" value={profileData.date_of_birth ? String(profileData.date_of_birth) : "—"} />
                  <Field label="Gender" value={String(profileData.gender ?? "—")} />
                  <Field label="Medicare" value={String(profileData.medicare_number ?? "—")} />
                  <Field label="Blood type" value={String(profileData.blood_type ?? "—")} />
                  <div className="sm:col-span-2">
                    <Field label="Address" value={String(profileData.address ?? "—")} />
                  </div>
                  <Field label="Emergency contact" value={String(profileData.emergency_contact_name ?? "—")} />
                  <Field label="Emergency phone" value={String(profileData.emergency_contact_phone ?? "—")} />
                  <div className="sm:col-span-2">
                    <Field label="Allergies" value={formatList(profileData.allergies)} />
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Conditions" value={formatList(profileData.conditions)} />
                  </div>
                </>
              ) : (
                <>
                  <Field label="AHPRA" value={String(profileData.ahpra ?? "—")} />
                  <Field
                    label="Gender"
                    value={
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="capitalize">{String(profileData.gender ?? "—")}</span>
                        {Boolean(profileData.female) && (
                          <span className="text-xs bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full font-medium normal-case">
                            Female GP
                          </span>
                        )}
                      </span>
                    }
                  />
                  <Field label="Specialty" value={String(profileData.specialty ?? "—")} />
                  <Field label="Clinic" value={String(profileData.clinic_name ?? "—")} />
                  <Field label="Suburb" value={String(profileData.suburb ?? "—")} />
                  <div className="sm:col-span-2">
                    <Field label="Clinic address" value={String(profileData.clinic_address ?? "—")} />
                  </div>
                  <Field label="Qualifications" value={String(profileData.qualifications ?? "—")} />
                  <Field
                    label="Billing"
                    value={profileData.bulk_billing ? "Bulk billing" : `$${profileData.consultation_fee ?? "—"}`}
                  />
                  <Field label="Telehealth" value={profileData.telehealth_available ? "Yes" : "No"} />
                  <div className="sm:col-span-2">
                    <Field label="Bio" value={String(profileData.bio ?? "—")} />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
