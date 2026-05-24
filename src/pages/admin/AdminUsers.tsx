import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { Search, MoreVertical, UserX, Trash2, MessageSquare, UserCheck, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { apiGet, apiPatch, apiDelete } from "../../lib/api";
import { useAdminStartMessage } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import AdminUserProfileModal from "../../components/AdminUserProfileModal";

type Role = "all" | "patient" | "doctor" | "admin";
type Status = "all" | "active" | "suspended" | "pending";

type UserRow = {
  id: number;
  accountType: string;
  name: string;
  email: string;
  role: string;
  joined: string;
  status: string;
  appointments: number;
  avatar: string;
};

const ROLE_COLORS: Record<string, string> = {
  patient: "bg-blue-50 text-primary border-blue-200",
  doctor: "bg-purple-50 text-purple-700 border-purple-200",
  admin: "bg-amber-50 text-amber-700 border-amber-200",
};
const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-50 text-green-700 border-green-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};
const AVATAR_COLORS = ["bg-primary", "bg-purple-500", "bg-green-600", "bg-amber-500", "bg-pink-500", "bg-cyan-600"];

export default function AdminUsers() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const startMessage = useAdminStartMessage();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role>("all");
  const [statusFilter, setStatusFilter] = useState<Status>("all");
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [profileTarget, setProfileTarget] = useState<{ id: number; accountType: "patient" | "doctor"; name: string } | null>(null);
  const perPage = 8;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-users", roleFilter, statusFilter],
    queryFn: () => {
      const p = new URLSearchParams();
      if (roleFilter !== "all") p.set("role", roleFilter);
      if (statusFilter !== "all") p.set("status", statusFilter);
      return apiGet<{ data: UserRow[] }>(`/admin/users?${p}`);
    },
  });

  const updateUser = useMutation({
    mutationFn: ({ id, accountType, status }: { id: number; accountType: string; status: string }) =>
      apiPatch(`/admin/users/${id}`, { account_type: accountType, status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const deleteUser = useMutation({
    mutationFn: ({ id, accountType }: { id: number; accountType: string }) =>
      apiDelete(`/admin/users/${id}?account_type=${accountType}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const users = data?.data ?? [];

  const filtered = users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (statusFilter !== "all" && u.status !== statusFilter) return false;
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  function rowKey(u: UserRow) {
    return `${u.accountType}-${u.id}`;
  }

  function toggleSuspend(u: UserRow) {
    updateUser.mutate({
      id: u.id,
      accountType: u.accountType,
      status: u.status === "suspended" ? "active" : "suspended",
    });
    setOpenMenu(null);
  }

  async function sendMessage(u: UserRow) {
    if (u.role === "admin") return;
    const res = await startMessage.mutateAsync({
      receiver_type: u.role as "patient" | "doctor",
      receiver_id: u.id,
    });
    setOpenMenu(null);
    navigate(`/admin/chat?conversation=${res.conversation_id}`);
  }

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const stats = [
    { label: "Total Users", value: users.length },
    { label: "Patients", value: users.filter((u) => u.role === "patient").length },
    { label: "Doctors", value: users.filter((u) => u.role === "doctor").length },
    { label: "Suspended", value: users.filter((u) => u.status === "suspended").length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage patients, doctors, and administrators</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm">
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 flex-1 min-w-48">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search users..."
              className="bg-transparent text-sm outline-none placeholder:text-muted-foreground flex-1"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value as Role); setPage(1); }}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All Roles</option>
            <option value="patient">Patients</option>
            <option value="doctor">Doctors</option>
            <option value="admin">Admins</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as Status); setPage(1); }}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-background outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">User</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Email</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Role</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.map((user, idx) => (
                <tr key={rowKey(user)} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0 ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                        {user.avatar}
                      </div>
                      <span className="font-medium text-foreground">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground hidden sm:table-cell">{user.email}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${ROLE_COLORS[user.role]}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_COLORS[user.status]}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === rowKey(user) ? null : rowKey(user))}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenu === rowKey(user) && (
                      <div className="absolute right-4 top-10 z-20 bg-card border border-border rounded-xl shadow-lg py-1.5 w-48">
                        {(user.role === "patient" || user.role === "doctor") && (
                          <button
                            onClick={() => {
                              setProfileTarget({
                                id: user.id,
                                accountType: user.role as "patient" | "doctor",
                                name: user.name,
                              });
                              setOpenMenu(null);
                            }}
                            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-foreground hover:bg-muted"
                          >
                            <Eye className="w-4 h-4" /> View profile
                          </button>
                        )}
                        {user.status === "pending" && user.role === "patient" && (
                          <button
                            onClick={() => {
                              updateUser.mutate({ id: user.id, accountType: user.accountType, status: "active" });
                              setOpenMenu(null);
                            }}
                            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-green-700 hover:bg-muted"
                          >
                            <UserCheck className="w-4 h-4" /> Approve account
                          </button>
                        )}
                        {user.role !== "admin" && (
                          <button
                            onClick={() => sendMessage(user)}
                            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-foreground hover:bg-muted"
                          >
                            <MessageSquare className="w-4 h-4" /> Send message
                          </button>
                        )}
                        {user.role !== "admin" && (
                          <button
                            onClick={() => toggleSuspend(user)}
                            className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-muted text-amber-600"
                          >
                            {user.status === "suspended" ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                            {user.status === "suspended" ? "Reactivate" : "Suspend"}
                          </button>
                        )}
                        {user.role !== "admin" && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete ${user.name}?`)) {
                                deleteUser.mutate({ id: user.id, accountType: user.accountType });
                              }
                              setOpenMenu(null);
                            }}
                            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-destructive hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <AdminUserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </div>
  );
}
