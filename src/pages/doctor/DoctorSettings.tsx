import { useEffect, useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import PersonAvatar from "../../components/PersonAvatar";
import { useUpdateDoctorProfile } from "../../hooks";
import { apiErrorMessage } from "../../lib/api";

type Tab = "profile" | "notifications" | "security" | "availability";

function listToText(value: unknown): string {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  return typeof value === "string" ? value : "";
}

function textToList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const TOGGLE_ITEMS = [
  { key: "newAppt", label: "New appointments", sub: "In-app alert when a patient books" },
  { key: "cancellation", label: "Cancellations", sub: "In-app alert when a patient cancels" },
  { key: "messages", label: "Telehealth messages", sub: "In-app alert for new patient messages" },
  { key: "results", label: "Records & results", sub: "When records are added to a patient file" },
];

export default function DoctorSettings() {
  const { user, updateUser, refreshUser } = useAuth();
  const saveProfile = useUpdateDoctorProfile();
  const [tab, setTab] = useState<Tab>("profile");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    newAppt: true, cancellation: true, messages: true, results: true,
  });
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    ahpra: "",
    specialty: "",
    qualifications: "",
    clinic: "",
    address: "",
    suburb: "",
    bio: "",
    languages: "",
    specializations: "",
    consultationFee: "",
    telehealth: true,
    bulkBilling: true,
    gender: "male" as "male" | "female",
  });
  const [weekHours, setWeekHours] = useState<Record<string, string>>({
    mon: "8:00-18:00", tue: "8:00-18:00", wed: "8:00-18:00", thu: "8:00-18:00", fri: "8:00-18:00",
  });

  useEffect(() => {
    if (!user) return;
    const d = user.doctor as Record<string, unknown> | undefined;
    setProfile({
      name: user.name ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      ahpra: (d?.ahpra as string) ?? "",
      specialty: (d?.specialty as string) ?? "",
      qualifications: (d?.qualifications as string) ?? "",
      clinic: (d?.clinic_name as string) ?? "",
      address: (d?.clinic_address as string) ?? "",
      suburb: (d?.suburb as string) ?? "",
      bio: (d?.bio as string) ?? "",
      languages: listToText(d?.languages),
      specializations: listToText(d?.specializations),
      consultationFee:
        d?.consultation_fee != null && d.consultation_fee !== ""
          ? String(d.consultation_fee)
          : "",
      telehealth: (d?.telehealth_available as boolean) ?? true,
      bulkBilling: (d?.bulk_billing as boolean) ?? true,
      gender:
        (d?.gender as "male" | "female") ??
        ((d?.female as boolean) ? "female" : "male"),
    });
    const dh = d?.default_hours as Record<string, string> | undefined;
    if (dh && typeof dh === "object") {
      setWeekHours((prev) => ({ ...prev, ...dh }));
    }
  }, [user]);

  async function save(includeAvailability = false) {
    setSaveError("");
    if (!profile.name.trim()) {
      setSaveError("Please enter your full name.");
      return;
    }
    const body: Record<string, unknown> = {
      name: profile.name.trim(),
      phone: profile.phone || null,
      ahpra: profile.ahpra || null,
      specialty: profile.specialty || null,
      qualifications: profile.qualifications || null,
      clinic_name: profile.clinic || null,
      clinic_address: profile.address || null,
      suburb: profile.suburb || null,
      bio: profile.bio || null,
      languages: textToList(profile.languages),
      specializations: textToList(profile.specializations),
      telehealth_available: profile.telehealth,
      bulk_billing: profile.bulkBilling,
    };
    if (!profile.bulkBilling && profile.consultationFee !== "") {
      const fee = Number(profile.consultationFee);
      if (!Number.isNaN(fee) && fee >= 0) {
        body.consultation_fee = fee;
      }
    }
    if (includeAvailability) {
      body.default_hours = weekHours;
    }
    try {
      const res = await saveProfile.mutateAsync(body);
      if (res.user) updateUser(res.user);
      else await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setSaveError(apiErrorMessage(err, "Could not save profile. Please try again."));
    }
  }

  function parseDayRange(value: string): { start: string; end: string } {
    if (value.includes(":")) {
      const [start, end] = value.split("-");
      return { start: start ?? "8:00", end: end ?? "18:00" };
    }
    const [sh, eh] = value.split("-");
    return { start: `${sh ?? 9}:00`, end: `${eh ?? 17}:00` };
  }

  function setDayHours(dayKey: string, start: string, end: string) {
    setWeekHours((prev) => ({ ...prev, [dayKey]: `${start}-${end}` }));
  }

  const TIME_START_OPTS = ["8:00", "8:30", "9:00", "9:30", "10:00", "11:00", "12:00", "13:00"];
  const TIME_END_OPTS = ["14:00", "15:00", "16:00", "16:30", "17:00", "17:30", "18:00"];

  function toggle(key: string) {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: "profile", label: "Professional Profile" },
    { key: "notifications", label: "Notifications" },
    { key: "security", label: "Security" },
    { key: "availability", label: "Availability" },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your profile and preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted rounded-xl p-1 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 min-w-fit py-2.5 px-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${tab === t.key ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-4">
            <PersonAvatar name={user?.name ?? "Doctor"} seed={user?.id} size="md" className="!rounded-full" />
            <div>
              <p className="font-semibold text-foreground">{user?.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Profile photo uses your name initials</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: "Full Name", key: "name" as const },
              { label: "Phone Number", key: "phone" as const },
              { label: "AHPRA Number", key: "ahpra" as const },
              { label: "Specialty", key: "specialty" as const },
              { label: "Qualifications", key: "qualifications" as const },
              { label: "Clinic / Practice", key: "clinic" as const },
              { label: "Suburb", key: "suburb" as const },
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</label>
                <input
                  value={profile[key]}
                  onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                  className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Email address</label>
              <input
                type="email"
                value={profile.email}
                readOnly
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-muted text-muted-foreground cursor-not-allowed"
              />
              <p className="text-xs text-muted-foreground mt-1">Email cannot be changed after registration.</p>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender</label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <input
                  value={profile.gender === "female" ? "Female" : "Male"}
                  readOnly
                  className="flex-1 min-w-[8rem] border border-border rounded-lg px-3 py-2 text-sm bg-muted text-muted-foreground cursor-not-allowed"
                />
                {profile.gender === "female" && (
                  <span className="text-xs bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-1 rounded-full font-medium shrink-0">
                    Female GP
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Set when you applied. Contact support if this was recorded incorrectly.
              </p>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Clinic address</label>
              <input
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Languages spoken</label>
              <input
                value={profile.languages}
                onChange={(e) => setProfile({ ...profile, languages: e.target.value })}
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
              <p className="text-xs text-muted-foreground mt-1">Separate multiple languages with commas (e.g. English, Mandarin, Hindi)</p>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Areas of specialisation</label>
              <input
                value={profile.specializations}
                onChange={(e) => setProfile({ ...profile, specializations: e.target.value })}
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
              />
              <p className="text-xs text-muted-foreground mt-1">Separate with commas (e.g. Diabetes, Women's health, Mental health)</p>
            </div>
            {!profile.bulkBilling && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Consultation fee (AUD)</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={profile.consultationFee}
                  onChange={(e) => setProfile({ ...profile, consultationFee: e.target.value })}
                  className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Professional Bio</label>
              <textarea
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                rows={3}
                className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Practice Preferences</p>
            {[
              { key: "telehealth", label: "Accept Telehealth consultations" },
              { key: "bulkBilling", label: "Bulk billing available" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between">
                <p className="text-sm text-foreground">{label}</p>
                <button
                  onClick={() => setProfile((p) => ({ ...p, [key]: !(p as any)[key] }))}
                  className={`relative w-10 h-6 rounded-full transition-colors ${(profile as any)[key] ? "bg-primary" : "bg-muted-foreground/30"}`}
                >
                  <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${(profile as any)[key] ? "left-5" : "left-1"}`} />
                </button>
              </div>
            ))}
          </div>

          {saveError && <p className="text-sm text-red-600">{saveError}</p>}
          <button
            type="button"
            onClick={() => save()}
            disabled={saveProfile.isPending}
            className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60 ${saved ? "bg-green-600 text-white" : "bg-primary text-white hover:bg-blue-700"}`}
          >
            {saveProfile.isPending ? "Saving…" : saved ? <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Saved</span> : "Save Changes"}
          </button>
        </div>
      )}

      {tab === "notifications" && (
        <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-4">
          {TOGGLE_ITEMS.map(({ key, label, sub }) => (
            <div key={key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
              <div>
                <p className="text-sm font-medium text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
              </div>
              <button
                onClick={() => toggle(key)}
                className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${toggles[key] ? "bg-primary" : "bg-muted-foreground/30"}`}
              >
                <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${toggles[key] ? "left-5" : "left-1"}`} />
              </button>
            </div>
          ))}
          {saveError && <p className="text-sm text-red-600">{saveError}</p>}
          <button
            type="button"
            onClick={() => save()}
            disabled={saveProfile.isPending}
            className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors mt-2 disabled:opacity-60 ${saved ? "bg-green-600 text-white" : "bg-primary text-white hover:bg-blue-700"}`}
          >
            {saveProfile.isPending ? "Saving…" : saved ? <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Saved</span> : "Save Preferences"}
          </button>
        </div>
      )}

      {tab === "security" && (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-4">
            <h2 className="font-semibold text-foreground">Change Password</h2>
            {["Current Password", "New Password", "Confirm New Password"].map((label) => (
              <div key={label}>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</label>
                <div className="relative mt-1">
                  <input
                    type={showPass ? "text" : "password"}
                    placeholder="••••••••"
                    className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30 pr-10"
                  />
                  <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => void save()} className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${saved ? "bg-green-600 text-white" : "bg-primary text-white hover:bg-blue-700"}`}>
              {saved ? <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Updated</span> : "Update Password"}
            </button>
          </div>
        </div>
      )}

      {tab === "availability" && (
        <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-5">
          <p className="text-sm text-muted-foreground">
            Set your default working hours (8:00 AM – 6:00 PM). These times appear when patients book. Use My Schedule to block specific slots.
          </p>
          {(
            [
              { label: "Monday", key: "mon" },
              { label: "Tuesday", key: "tue" },
              { label: "Wednesday", key: "wed" },
              { label: "Thursday", key: "thu" },
              { label: "Friday", key: "fri" },
            ] as const
          ).map(({ label, key }) => {
            const { start, end } = parseDayRange(weekHours[key] ?? "8:00-18:00");
            return (
              <div key={key} className="flex items-center gap-4 flex-wrap">
                <p className="text-sm font-medium text-foreground w-24 shrink-0">{label}</p>
                <select
                  value={start}
                  onChange={(e) => setDayHours(key, e.target.value, end)}
                  className="border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {TIME_START_OPTS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <span className="text-muted-foreground text-sm">to</span>
                <select
                  value={end}
                  onChange={(e) => setDayHours(key, start, e.target.value)}
                  className="border border-border rounded-lg px-3 py-2 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {TIME_END_OPTS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground bg-muted/50 border border-border rounded-lg px-3 py-2">
            Saturday and Sunday are not available for bookings or scheduling.
          </p>
          <button
            type="button"
            onClick={() => save(true)}
            className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${saved ? "bg-green-600 text-white" : "bg-primary text-white hover:bg-blue-700"}`}
          >
            {saved ? <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Saved</span> : "Save Availability"}
          </button>
        </div>
      )}
    </div>
  );
}
