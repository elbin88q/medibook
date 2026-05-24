/** Clinic hours: 8:00 AM – 6:00 PM (one row per hour, matches API slot.hour). */
export function buildScheduleHourLabels(): string[] {
  const labels: string[] = [];
  for (let h = 8; h <= 18; h++) {
    const d = new Date(1970, 0, 1, h, 0);
    labels.push(
      d.toLocaleTimeString("en-AU", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
    );
  }
  return labels;
}

export const SCHEDULE_HOURS = buildScheduleHourLabels();

export function hourStringToInt(hour: string): number {
  const match = hour.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const isPm = match[3].toUpperCase() === "PM";
    if (isPm && h !== 12) h += 12;
    if (!isPm && h === 12) h = 0;
    return h;
  }
  const d = new Date(`1970-01-01 ${hour}`);
  return Number.isNaN(d.getTime()) ? 0 : d.getHours();
}
