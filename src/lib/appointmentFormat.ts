export function formatAppointmentDate(date: string): string {
  if (!date) return "";
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T12:00:00`)
    : new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatAppointmentType(type?: string): string {
  if (!type) return "";
  if (type === "telehealth") return "Telehealth";
  if (type === "in-person") return "In-person";
  return type.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function isTelehealthType(type?: string): boolean {
  return type === "telehealth" || type === "Telehealth";
}
