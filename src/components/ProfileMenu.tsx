import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronDown, User, Bell, LogOut, Home } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { notificationsPath, settingsPath } from "../lib/dashboardPaths";

export default function ProfileMenu({
  accent,
  roleLabel,
  unreadCount = 0,
}: {
  accent: string;
  roleLabel: string;
  unreadCount?: number;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  if (!user) return null;

  const profileHref = settingsPath(user.role);
  const notifHref = notificationsPath(user.role);

  async function handleLogout() {
    setOpen(false);
    await logout();
    navigate("/login");
  }

  return (
    <div className="relative flex items-center gap-1 pl-2 border-l border-border" ref={ref}>
      <Link
        to={profileHref}
        className="flex items-center gap-2 rounded-lg hover:bg-muted/60 py-1 px-1 transition-colors"
        title="Account settings"
      >
        <div className={`w-8 h-8 rounded-full ${accent} flex items-center justify-center text-white text-xs font-semibold`}>
          {user.initials}
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-sm font-medium text-foreground leading-none">{user.name}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{roleLabel}</p>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 bg-card border border-border rounded-xl shadow-lg py-1.5 z-50">
          <Link
            to={profileHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <User className="w-4 h-4 text-muted-foreground" />
            Account settings
          </Link>
          <Link
            to={notifHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <Bell className="w-4 h-4 text-muted-foreground" />
            Notifications
            {unreadCount > 0 && (
              <span className="ml-auto text-xs bg-red-500 text-white px-1.5 py-0.5 rounded-full">{unreadCount}</span>
            )}
          </Link>
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <Home className="w-4 h-4 text-muted-foreground" />
            Go Home
          </Link>
          <div className="my-1 border-t border-border" />
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-destructive hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
