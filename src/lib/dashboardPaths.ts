import type { UserRole } from "./types";

export function patientBookPath(doctorId: number | string): string {
  return `/dashboard/book/${doctorId}`;
}

export function loginStateForBooking(doctorId: number | string) {
  return { from: patientBookPath(doctorId) };
}

export function settingsPath(role: UserRole): string {
  if (role === "admin") return "/admin/settings";
  if (role === "doctor") return "/doctor-dashboard/settings";
  return "/dashboard/settings";
}

export function notificationsPath(role: UserRole): string {
  if (role === "admin") return "/admin/notifications";
  if (role === "doctor") return "/doctor-dashboard/notifications";
  return "/dashboard/notifications";
}

export function messagesPath(role: UserRole): string {
  if (role === "admin") return "/admin/chat";
  if (role === "doctor") return "/doctor-dashboard/telehealth";
  return "/dashboard/telehealth";
}
