import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X, Clock } from "lucide-react";
import { useSchedule, type ScheduleSlot } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import { SCHEDULE_HOURS, hourStringToInt } from "../../lib/scheduleHours";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const HOURS = SCHEDULE_HOURS;

function formatWeekDate(d: Date): string {
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isWeekendDate(dateKey: string): boolean {
  const day = new Date(`${dateKey}T12:00:00`).getDay();
  return day === 0 || day === 6;
}

type AddMode = { day: number; hour: string } | null;

export default function DoctorSchedule() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [addMode, setAddMode] = useState<AddMode>(null);
  const [addType, setAddType] = useState<"available" | "blocked">("available");
  const { weekStart, weekDates, weekLabel } = useMemo(() => {
    const start = new Date();
    const day = start.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diff + weekOffset * 7);
    start.setHours(0, 0, 0, 0);

    const dates = Array.from({ length: 5 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });

    return {
      weekStart: toDateKey(dates[0]),
      weekDates: dates.map(toDateKey),
      weekLabel: `${formatWeekDate(dates[0])} – ${formatWeekDate(dates[4])} ${dates[4].getFullYear()}`,
    };
  }, [weekOffset]);

  const endDate = weekDates[4];
  const { data, isLoading, isError, refetch, upsertSlot } = useSchedule(weekStart, endDate);
  const apiSlots = data?.data ?? [];

  const todayKey = toDateKey(new Date());
  const todayIndex = weekDates.findIndex((d) => d === todayKey);

  function isPastDay(day: number): boolean {
    const d = new Date(`${weekDates[day]}T12:00:00`);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return d < todayStart;
  }

  function getSlot(day: number, hour: string): ScheduleSlot | undefined {
    const date = weekDates[day];
    const hourInt = hourStringToInt(hour);
    return apiSlots.find((s) => s.date === date && s.hour === hourInt);
  }

  function handleCellClick(day: number, hour: string) {
    if (isPastDay(day)) return;
    const existing = getSlot(day, hour);
    if (existing?.type === "booked") return;
    if (existing) {
      const nextType = existing.type === "available" ? "blocked" : "available";
      upsertSlot.mutate({ date: weekDates[day], hour: hourStringToInt(hour), type: nextType });
      return;
    }
    setAddMode({ day, hour });
  }

  function confirmAdd() {
    if (!addMode) return;
    upsertSlot.mutate(
      { date: weekDates[addMode.day], hour: hourStringToInt(addMode.hour), type: addType },
      { onSuccess: () => setAddMode(null) }
    );
  }

  const booked = apiSlots.filter((s) => s.type === "booked").length;
  const available = apiSlots.filter((s) => s.type === "available").length;
  const blocked = apiSlots.filter((s) => s.type === "blocked").length;

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Schedule</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Week of {weekLabel} · Mon–Fri · 8:00 AM – 6:00 PM
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-2 rounded-lg border border-border hover:bg-muted transition-colors"
          >
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-2 rounded-lg border border-border hover:bg-muted transition-colors"
          >
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-4">
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-primary inline-block" /> Booked ({booked})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-green-400 inline-block" /> Available ({available})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-muted-foreground/30 inline-block" /> Blocked ({blocked})
          </span>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-auto">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-6 border-b border-border">
            <div className="px-3 py-3 text-xs font-semibold text-muted-foreground" />
            {WEEKDAYS.map((d, i) => (
              <div
                key={d}
                className={`px-3 py-3 text-center border-l border-border ${i === todayIndex ? "bg-blue-50" : ""}`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-wide ${
                    i === todayIndex ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {d}
                </p>
                <p
                  className={`text-sm font-semibold mt-0.5 ${
                    i === todayIndex ? "text-primary" : "text-foreground"
                  }`}
                >
                  {formatWeekDate(new Date(weekDates[i] + "T12:00:00"))}
                </p>
              </div>
            ))}
          </div>

          {HOURS.map((hour) => (
            <div key={hour} className="grid grid-cols-6 border-b border-border last:border-0">
              <div className="px-3 py-2 text-xs text-muted-foreground flex items-center">{hour}</div>
              {WEEKDAYS.map((_, i) => {
                const slot = getSlot(i, hour);
                const past = isPastDay(i);
                const interactive = !past && slot?.type !== "booked";
                return (
                  <div
                    key={i}
                    role={interactive ? "button" : undefined}
                    tabIndex={interactive ? 0 : undefined}
                    onClick={() => interactive && handleCellClick(i, hour)}
                    onKeyDown={(e) => interactive && e.key === "Enter" && handleCellClick(i, hour)}
                    className={`border-l border-border px-1.5 py-1.5 min-h-[44px] transition-colors group ${
                      slot?.type === "booked"
                        ? "bg-primary/10"
                        : slot?.type === "available"
                          ? "bg-green-50 hover:bg-green-100 cursor-pointer"
                          : slot?.type === "blocked"
                            ? "bg-muted/60 hover:bg-muted cursor-pointer"
                            : past
                              ? "bg-muted/20"
                              : "hover:bg-muted/30 cursor-pointer"
                    } ${i === todayIndex && !slot && !past ? "bg-blue-50/30" : ""}`}
                  >
                    {slot?.type === "booked" && (
                      <div className="text-xs leading-tight">
                        <p className="font-semibold text-primary truncate">
                          {slot.patient_name ?? "Patient"}
                        </p>
                        <p className="text-muted-foreground truncate">{slot.reason ?? "Appointment"}</p>
                      </div>
                    )}
                    {slot?.type === "available" && (
                      <div className="text-xs text-green-700 font-medium flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Open
                      </div>
                    )}
                    {slot?.type === "blocked" && (
                      <p className="text-xs text-muted-foreground font-medium">Blocked</p>
                    )}
                    {!slot && past && (
                      <p className="text-[10px] text-muted-foreground/60 text-center">—</p>
                    )}
                    {!slot && !past && (
                      <div className="w-full h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Plus className="w-3 h-3 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {addMode && !isWeekendDate(weekDates[addMode.day]) && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl shadow-xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Add Slot</h3>
              <button type="button" onClick={() => setAddMode(null)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              {WEEKDAYS[addMode.day]}{" "}
              {formatWeekDate(new Date(weekDates[addMode.day] + "T12:00:00"))} at {addMode.hour}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddType("available")}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  addType === "available"
                    ? "bg-green-50 text-green-700 border-green-300"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                Available
              </button>
              <button
                type="button"
                onClick={() => setAddType("blocked")}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  addType === "blocked"
                    ? "bg-muted text-foreground border-foreground/20"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                Blocked
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddMode(null)}
                className="flex-1 border border-border text-foreground text-sm font-medium py-2 rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAdd}
                className="flex-1 bg-primary text-white text-sm font-semibold py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
