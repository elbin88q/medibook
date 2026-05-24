import { useEffect, useState } from "react";
import { User, Bell, Lock, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useUpdateProfile } from "../../hooks";
import { apiErrorMessage } from "../../lib/api";

type SettingsTab = "profile" | "notifications" | "security";

export default function DashboardSettings() {
  const { user, updateUser, refreshUser } = useAuth();
  const updateProfile = useUpdateProfile();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const nameParts = (user?.name ?? "").split(" ");
  const patientProfile = (user?.profile ?? {}) as Record<string, string>;

  const [profile, setProfile] = useState({
    firstName: nameParts[0] ?? "",
    lastName: nameParts.slice(1).join(" ") ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    dob: patientProfile.date_of_birth ?? "",
    age: String(patientProfile.age ?? ""),
    gender: patientProfile.gender ?? "prefer-not",
    address: patientProfile.address ?? "",
    medicare: patientProfile.medicare_number ?? "",
    emergencyName: patientProfile.emergency_contact_name ?? "",
    emergencyPhone: patientProfile.emergency_contact_phone ?? "",
  });

  useEffect(() => {
    if (!user) return;
    const parts = user.name.split(" ");
    const pp = (user.profile ?? {}) as Record<string, unknown>;
    const prefs = (pp.notification_prefs ?? {}) as Record<string, boolean>;
    setProfile({
      firstName: parts[0] ?? "",
      lastName: parts.slice(1).join(" "),
      email: user.email,
      phone: user.phone ?? "",
      dob: typeof pp.date_of_birth === "string" ? pp.date_of_birth.slice(0, 10) : "",
      age: pp.age != null && pp.age !== "" ? String(pp.age) : "",
      gender: (pp.gender as string) ?? "prefer-not",
      address: (pp.address as string) ?? "",
      medicare: (pp.medicare_number as string) ?? "",
      emergencyName: (pp.emergency_contact_name as string) ?? "",
      emergencyPhone: (pp.emergency_contact_phone as string) ?? "",
    });
    setNotifs({
      inAppAppointments: prefs.inAppAppointments ?? true,
      inAppTelehealth: prefs.inAppTelehealth ?? true,
      inAppPrescriptions: prefs.inAppPrescriptions ?? true,
    });
  }, [user]);

  const [notifs, setNotifs] = useState({
    inAppAppointments: true,
    inAppTelehealth: true,
    inAppPrescriptions: true,
  });

  function toggleNotif(key: keyof typeof notifs) {
    setNotifs((n) => ({ ...n, [key]: !n[key] }));
  }

  function handleSave() {
    setSaveError("");
    const fullName = `${profile.firstName} ${profile.lastName}`.trim();
    if (!fullName) {
      setSaveError("Please enter your first and last name.");
      return;
    }
    updateProfile.mutate(
      {
        name: fullName,
        phone: profile.phone || null,
        age:
          profile.age !== "" && !Number.isNaN(Number(profile.age))
            ? Number(profile.age)
            : null,
        gender: profile.gender,
        date_of_birth: profile.dob || null,
        address: profile.address || null,
        medicare_number: profile.medicare || null,
        emergency_contact_name: profile.emergencyName || null,
        emergency_contact_phone: profile.emergencyPhone || null,
        notification_prefs: notifs,
      },
      {
        onSuccess: async (res) => {
          if (res.user) updateUser(res.user);
          else await refreshUser();
          setSaved(true);
          setTimeout(() => setSaved(false), 2500);
        },
        onError: (err) => {
          setSaveError(apiErrorMessage(err, "Could not save profile. Please try again."));
        },
      }
    );
  }

  const TABS: { key: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "profile", label: "Profile", icon: User },
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "security", label: "Security", icon: Lock },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your profile and account security</p>
      </div>

      <div className="flex gap-1 bg-muted rounded-xl p-1 flex-wrap">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab.key ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <div className="bg-card border border-border rounded-xl shadow-sm divide-y divide-border">
          <div className="flex items-center gap-4 p-6">
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold">
              {profile.firstName[0]}{profile.lastName[0]}
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                {profile.firstName} {profile.lastName}
              </h3>
              <p className="text-sm text-muted-foreground">{profile.email}</p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "First name", key: "firstName", type: "text" },
                { label: "Last name", key: "lastName", type: "text" },
                { label: "Email address", key: "email", type: "email" },
                { label: "Phone number", key: "phone", type: "tel" },
                { label: "Date of birth", key: "dob", type: "date" },
                { label: "Age", key: "age", type: "number" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-foreground mb-1.5">{field.label}</label>
                  <input
                    type={field.type}
                    value={profile[field.key as keyof typeof profile]}
                    onChange={(e) => setProfile((p) => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Gender</label>
                <select
                  value={profile.gender}
                  onChange={(e) => setProfile((p) => ({ ...p, gender: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="prefer-not">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Home address</label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
              />
            </div>
          </div>

          <div className="p-6 space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Health Information</h3>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Medicare Card Number</label>
              <input
                type="text"
                value={profile.medicare}
                onChange={(e) => setProfile((p) => ({ ...p, medicare: e.target.value }))}
                className="w-full sm:w-64 px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background font-mono"
              />
            </div>
          </div>

          <div className="p-6 space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Emergency Contact</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Contact name</label>
                <input
                  type="text"
                  value={profile.emergencyName}
                  onChange={(e) => setProfile((p) => ({ ...p, emergencyName: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Contact phone</label>
                <input
                  type="tel"
                  value={profile.emergencyPhone}
                  onChange={(e) => setProfile((p) => ({ ...p, emergencyPhone: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            MediBook currently sends in-app notifications only (no SMS or email). Choose which types appear in your
            Notifications page and bell icon.
          </p>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">In-app notifications</h3>
          {[
            {
              key: "inAppAppointments" as const,
              label: "Appointments",
              desc: "Booking confirmations, cancellations, and appointment updates",
            },
            {
              key: "inAppTelehealth" as const,
              label: "Telehealth messages",
              desc: "New messages from your doctor in Telehealth",
            },
            {
              key: "inAppPrescriptions" as const,
              label: "Prescriptions & records",
              desc: "When new prescriptions or medical records are added",
            },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleNotif(item.key)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${notifs[item.key] ? "bg-primary" : "bg-muted-foreground/30"}`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${notifs[item.key] ? "translate-x-5" : "translate-x-0.5"}`}
                />
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === "security" && (
        <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Change Password</h3>
          <p className="text-xs text-muted-foreground">
            Password changes are handled by your account email. Contact support if you need to reset your password.
          </p>
          <div className="space-y-3">
            {["Current password", "New password", "Confirm new password"].map((label) => (
              <div key={label}>
                <label className="block text-sm font-medium text-foreground mb-1.5">{label}</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 pr-10 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={updateProfile.isPending}
          className="bg-primary text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-60"
        >
          {updateProfile.isPending ? "Saving…" : "Save Changes"}
        </button>
        {saved && (
          <div className="flex items-center gap-2 text-sm text-green-700">
            <CheckCircle2 className="w-4 h-4" /> Saved successfully
          </div>
        )}
        {saveError && (
          <p className="text-sm text-red-600">{saveError}</p>
        )}
      </div>
    </div>
  );
}
