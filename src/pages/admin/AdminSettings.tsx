import { useEffect, useState } from "react";
import { User, Check } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useUpdateAdminProfile } from "../../hooks";
import { apiErrorMessage } from "../../lib/api";

export default function AdminSettings() {
  const { user, updateUser, refreshUser } = useAuth();
  const saveProfile = useUpdateAdminProfile();
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email);
  }, [user]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError("");
    if (!name.trim()) {
      setSaveError("Please enter a display name.");
      return;
    }
    saveProfile.mutate(
      { name: name.trim() },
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

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My profile</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Administrator account settings</p>
      </div>
      <form onSubmit={handleSave} className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-4 pb-4 border-b border-border">
          <div className="w-14 h-14 rounded-full bg-amber-600 flex items-center justify-center text-white font-bold">
            {user?.initials}
          </div>
          <div>
            <p className="font-semibold text-foreground">{name || user?.name}</p>
            <p className="text-sm text-muted-foreground">Administrator</p>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Display name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Email</label>
          <input
            type="email"
            value={email}
            readOnly
            className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-muted"
          />
          <p className="text-xs text-muted-foreground mt-1">Email cannot be changed here.</p>
        </div>
        {saveError && <p className="text-sm text-red-600">{saveError}</p>}
        <button
          type="submit"
          disabled={saveProfile.isPending}
          className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-60"
        >
          <User className="w-4 h-4" />
          {saveProfile.isPending ? "Saving…" : "Save profile"}
        </button>
        {saved && (
          <p className="text-sm text-green-700 flex items-center gap-1">
            <Check className="w-4 h-4" /> Profile saved successfully
          </p>
        )}
      </form>
    </div>
  );
}
