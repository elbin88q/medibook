import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, clearTokens, getToken, setTokens } from "../lib/api";
import type { AuthUser, LoginResponse, UserRole } from "../lib/types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, role?: UserRole) => Promise<AuthUser>;
  registerPatient: (data: { name: string; email: string; password: string; phone?: string }) => Promise<{ message: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DASHBOARD_BY_ROLE: Record<UserRole, string> = {
  patient: "/dashboard",
  doctor: "/doctor-dashboard",
  admin: "/admin",
};

export function dashboardPathForRole(role: UserRole): string {
  return DASHBOARD_BY_ROLE[role];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    try {
      const me = await apiGet<AuthUser>("/auth/me");
      setUser(me);
    } catch {
      setUser(null);
      clearTokens();
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string, role?: UserRole) => {
    const res = await apiPost<LoginResponse>("/auth/login", { email, password, role });
    setTokens(res.access_token, res.refresh_token);
    setUser(res.user as AuthUser);
    return res.user as AuthUser;
  }, []);

  const registerPatient = useCallback(
    async (data: { name: string; email: string; password: string; phone?: string }) => {
      return apiPost<{ message: string }>("/auth/register/patient", data);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiPost("/auth/logout", { refresh_token: localStorage.getItem("refresh_token") });
    } catch {
      /* ignore */
    }
    clearTokens();
    setUser(null);
  }, []);

  const updateUser = useCallback((next: AuthUser) => {
    setUser(next);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, registerPatient, logout, refreshUser, updateUser }),
    [user, loading, login, registerPatient, logout, refreshUser, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
