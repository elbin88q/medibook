import { Outlet, Link, useLocation, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, Calendar, Users, FileText, CreditCard,
  Settings, LogOut, Bell, Menu, CalendarHeart,
  BarChart2, Shield, Activity, Pill, CalendarDays,
  MessageCircle,
  Home,
} from "lucide-react";
import { useAuth, dashboardPathForRole } from "../context/AuthContext";
import {
  useAcknowledgeAdminNavBadge,
  useAcknowledgeDoctorNavBadge,
  useAdminNavBadges,
  useDoctorNavBadges,
  useTelehealthUnreadCount,
  useUnreadNotificationCount,
  type AdminNavBadges,
} from "../hooks";
import ProfileMenu from "./ProfileMenu";
import BrandLogo from "./BrandLogo";
import { QueryLoading } from "./QueryState";
import { notificationsPath } from "../lib/dashboardPaths";

const patientNav = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Calendar, label: "Appointments", href: "/dashboard/appointments" },
  { icon: Users, label: "Find Doctors", href: "/dashboard/find-doctors" },
  { icon: FileText, label: "Medical Records", href: "/dashboard/records" },
  { icon: CreditCard, label: "Payments", href: "/dashboard/payments" },
  { icon: CalendarHeart, label: "Telehealth", href: "/dashboard/telehealth" },
  { icon: Settings, label: "My Profile", href: "/dashboard/settings" },
];

const doctorNav = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/doctor-dashboard" },
  { icon: Calendar, label: "Appointments", href: "/doctor-dashboard/appointments" },
  { icon: Users, label: "Patients", href: "/doctor-dashboard/patients" },
  { icon: FileText, label: "Medical Records", href: "/doctor-dashboard/records" },
  { icon: Pill, label: "Prescriptions", href: "/doctor-dashboard/prescriptions" },
  { icon: CalendarDays, label: "My Schedule", href: "/doctor-dashboard/schedule" },
  { icon: CalendarHeart, label: "Telehealth", href: "/doctor-dashboard/telehealth" },
  { icon: Settings, label: "My Profile", href: "/doctor-dashboard/settings" },
];

const ADMIN_NAV_ACK: Partial<Record<string, keyof AdminNavBadges>> = {
  "/admin/users": "users",
  "/admin/approvals": "approvals",
  "/admin/appointments": "appointments",
  "/admin/revenue": "revenue",
  "/admin/logs": "logs",
};

const adminNav = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
  { icon: Users, label: "User Management", href: "/admin/users" },
  { icon: Shield, label: "Doctor Approvals", href: "/admin/approvals" },
  { icon: Calendar, label: "Appointments", href: "/admin/appointments" },
  { icon: BarChart2, label: "Analytics", href: "/admin/analytics" },
  { icon: CreditCard, label: "Revenue", href: "/admin/revenue" },
  { icon: MessageCircle, label: "Telehealth", href: "/admin/chat" },
  { icon: Activity, label: "System Logs", href: "/admin/logs" },
  { icon: Settings, label: "My Profile", href: "/admin/settings" },
];

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const qc = useQueryClient();
  const { user, logout, loading } = useAuth();
  const lastAckPath = useRef<string | null>(null);
  const { data: unreadData } = useUnreadNotificationCount();
  const { data: telehealthUnread } = useTelehealthUnreadCount();
  const isAdmin = user?.role === "admin";
  const isDoctor = user?.role === "doctor";
  const { data: adminNavBadges } = useAdminNavBadges(!!isAdmin);
  const { data: doctorNavBadges } = useDoctorNavBadges(!!isDoctor);
  const acknowledgeAdminNav = useAcknowledgeAdminNavBadge();
  const acknowledgeDoctorNav = useAcknowledgeDoctorNavBadge();
  const unreadCount = unreadData?.count ?? 0;
  const telehealthBadge = telehealthUnread?.count ?? 0;

  function sidebarBadge(href: string): number {
    if (href.includes("telehealth") || href === "/admin/chat") {
      return telehealthBadge;
    }
    if (isAdmin) {
      const map: Record<string, keyof AdminNavBadges> = {
        "/admin/users": "users",
        "/admin/approvals": "approvals",
        "/admin/appointments": "appointments",
        "/admin/revenue": "revenue",
        "/admin/logs": "logs",
      };
      const key = map[href];
      if (!key) return 0;
      if (location.pathname === href) return 0;
      return adminNavBadges?.badges?.[key] ?? 0;
    }
    if (isDoctor && href === "/doctor-dashboard/appointments") {
      if (location.pathname === href) return 0;
      return doctorNavBadges?.badges?.appointments ?? 0;
    }
    return 0;
  }

  const navItems = isAdmin ? adminNav : isDoctor ? doctorNav : patientNav;
  const accent = isAdmin ? "bg-amber-600" : isDoctor ? "bg-purple-600" : "bg-primary";
  const roleLabel = isAdmin ? "Administrator" : isDoctor ? "General Practitioner" : "Patient";

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  useEffect(() => {
    document.documentElement.classList.add("dashboard-shell");
    document.body.classList.add("dashboard-shell");
    return () => {
      document.documentElement.classList.remove("dashboard-shell");
      document.body.classList.remove("dashboard-shell");
    };
  }, []);

  useEffect(() => {
    if (!user || lastAckPath.current === location.pathname) return;
    lastAckPath.current = location.pathname;

    if (isAdmin) {
      const section = ADMIN_NAV_ACK[location.pathname];
      if (section) {
        qc.setQueryData(
          ["admin-nav-badges"],
          (old: { badges: AdminNavBadges } | undefined) => ({
            badges: {
              users: 0,
              approvals: 0,
              appointments: 0,
              revenue: 0,
              logs: 0,
              ...old?.badges,
              [section]: 0,
            },
          })
        );
        acknowledgeAdminNav.mutate(section);
      }
    }
    if (isDoctor && location.pathname === "/doctor-dashboard/appointments") {
      qc.setQueryData(["doctor-nav-badges"], { badges: { appointments: 0 } });
      acknowledgeDoctorNav.mutate("appointments");
    }
  }, [location.pathname, isAdmin, isDoctor, user, qc, acknowledgeAdminNav, acknowledgeDoctorNav]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <QueryLoading rows={4} />
      </div>
    );
  }

  if (!user) return null;

  const homeHref = dashboardPathForRole(user.role);

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex h-full w-64 flex-col bg-accent
          transition-transform duration-200 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        <div className="px-5 py-4 border-b border-white/10 shrink-0">
          <BrandLogo to={homeHref} variant="light" />
        </div>

        <div className="px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-full ${accent} flex items-center justify-center text-white text-sm font-semibold shrink-0`}>
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-white/50 truncate">{roleLabel}</p>
            </div>
          </div>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            const badge = sidebarBadge(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${isActive ? "bg-white/15 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}
                `}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {badge > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 pb-4 border-t border-white/10 pt-3 shrink-0 space-y-0.5">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/65 hover:bg-white/10 hover:text-white transition-colors w-full"
          >
            <Home className="w-4 h-4 shrink-0" />
            Go Home
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/65 hover:bg-white/10 hover:text-white transition-colors w-full"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="fixed inset-0 z-0 flex min-w-0 flex-col overflow-hidden lg:left-64">
        <header className="z-30 flex h-14 shrink-0 items-center gap-4 border-b border-border bg-white px-4 sm:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to="/"
            className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary px-3 py-2 rounded-lg hover:bg-muted transition-colors"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>

          <div className="flex-1" />

          <Link
            to={user ? notificationsPath(user.role) : "/dashboard/notifications"}
            className="relative p-2 rounded-lg hover:bg-muted transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <ProfileMenu accent={accent} roleLabel={roleLabel} unreadCount={unreadCount} />
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <div className="flex min-h-0 flex-col">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
