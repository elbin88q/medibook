function resolveApiBase(): string {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/ /g, "%20");
  }
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    const match = path.match(/^(.*?Medibook(?:%20| )GP)/i);
    if (match) {
      const root = match[1].replace(/ /g, "%20");
      return `${window.location.origin}${root}/backend/public/api/v1`;
    }
  }
  return "http://127.0.0.1:8000/api/v1";
}

const API_BASE = resolveApiBase();

export type ApiError = { message: string; status: number };

export function apiErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err && typeof (err as ApiError).message === "string") {
    return (err as ApiError).message;
  }
  return fallback;
}

export function getToken(): string | null {
  return localStorage.getItem("access_token");
}

function getRefreshToken(): string | null {
  return localStorage.getItem("refresh_token");
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

/** Only one refresh at a time — parallel 401s were invalidating the rotated refresh token on reload. */
let refreshInFlight: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refresh = getRefreshToken();
    if (!refresh) return false;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      setTokens(data.access_token, data.refresh_token);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && token) {
    const ok = await refreshAccessToken();
    if (ok) {
      headers.Authorization = `Bearer ${getToken()}`;
      res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw { message: body.message || res.statusText, status: res.status } as ApiError;
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const apiGet = <T>(path: string) => api<T>(path);
export const apiPost = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) });
export const apiPatch = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "PATCH", body: JSON.stringify(body) });
export const apiDelete = <T>(path: string) => api<T>(path, { method: "DELETE" });

function filenameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const match = header.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)/i);
  return match?.[1]?.trim() || fallback;
}

export async function apiDownloadBlob(path: string, filename: string): Promise<void> {
  const token = getToken();
  let res = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: "application/pdf, text/html;q=0.9, */*;q=0.8",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 401 && token) {
    const ok = await refreshAccessToken();
    if (ok) {
      res = await fetch(`${API_BASE}${path}`, {
        headers: {
          Accept: "application/pdf, text/html;q=0.9, */*;q=0.8",
          Authorization: `Bearer ${getToken()}`,
        },
      });
    }
  }
  if (!res.ok) throw { message: "Download failed", status: res.status } as ApiError;

  const contentType = res.headers.get("Content-Type") ?? "";
  const resolvedName = filenameFromDisposition(res.headers.get("Content-Disposition"), filename);

  if (contentType.includes("text/html")) {
    const html = await res.text();
    const win = window.open("", "_blank");
    if (!win) throw { message: "Allow pop-ups to view the invoice, then use Print to save as PDF.", status: 0 } as ApiError;
    win.document.open();
    win.document.write(html);
    win.document.close();
    return;
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = resolvedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function apiOpenBlob(path: string): Promise<void> {
  const token = getToken();
  let res = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: "application/pdf,image/*,*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 401 && token) {
    const ok = await refreshAccessToken();
    if (ok) {
      res = await fetch(`${API_BASE}${path}`, {
        headers: {
          Accept: "application/pdf,image/*,*/*",
          Authorization: `Bearer ${getToken()}`,
        },
      });
    }
  }
  if (!res.ok) throw { message: "Could not open file", status: res.status } as ApiError;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, "_blank");
  if (!opened) {
    URL.revokeObjectURL(url);
    throw { message: "Allow pop-ups to view this document.", status: 0 } as ApiError;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
