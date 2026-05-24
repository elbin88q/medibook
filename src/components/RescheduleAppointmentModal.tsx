import { useState } from "react";
import { X, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useDoctor } from "../hooks";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);
  return days;
}

function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

type Props = {
  open: boolean;
  onClose: () => void;
  doctorId: number;
  doctorName: string;
  currentDate: string;
  currentTime: string;
  onConfirm: (date: string, time: string) => void;
  isPending?: boolean;
  error?: string | null;
};

export default function RescheduleAppointmentModal({
  open,
  onClose,
  doctorId,
  doctorName,
  currentDate,
  currentTime,
  onConfirm,
  isPending,
  error,
}: Props) {
  const { data: doctorData, isLoading } = useDoctor(open ? String(doctorId) : undefined);
  const availableTimesMap =
    (doctorData as { availableTimes?: Record<string, string[]> } | undefined)?.availableTimes ?? {};

  const initial = currentDate ? new Date(`${currentDate}T12:00:00`) : new Date();
  const [calYear, setCalYear] = useState(initial.getFullYear());
  const [calMonth, setCalMonth] = useState(initial.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(currentDate || null);
  const [selectedTime, setSelectedTime] = useState<string | null>(currentTime || null);

  if (!open) return null;

  const calDays = getCalendarDays(calYear, calMonth);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const availableTimes = selectedDate ? (availableTimesMap[selectedDate] || []) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div
        role="dialog"
        aria-labelledby="reschedule-title"
        className="bg-card border border-border rounded-xl shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 id="reschedule-title" className="font-semibold text-foreground">
              Reschedule appointment
            </h2>
            <p className="text-sm text-muted-foreground">{doctorName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground text-center py-6">Loading availability…</p>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-foreground">
                    {MONTHS[calMonth]} {calYear}
                  </p>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 0) {
                          setCalYear((y) => y - 1);
                          setCalMonth(11);
                        } else setCalMonth((m) => m - 1);
                        setSelectedDate(null);
                        setSelectedTime(null);
                      }}
                      className="p-1.5 rounded-lg hover:bg-muted"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 11) {
                          setCalYear((y) => y + 1);
                          setCalMonth(0);
                        } else setCalMonth((m) => m + 1);
                        setSelectedDate(null);
                        setSelectedTime(null);
                      }}
                      className="p-1.5 rounded-lg hover:bg-muted"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {DAYS.map((d) => (
                    <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calDays.map((day, i) => {
                    if (!day) return <div key={i} />;
                    const dateKey = toDateKey(calYear, calMonth, day);
                    const isAvailable = dateKey in availableTimesMap;
                    const isSelected = selectedDate === dateKey;
                    const isPast = new Date(dateKey) < today;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!isAvailable || isPast}
                        onClick={() => {
                          setSelectedDate(dateKey);
                          setSelectedTime(null);
                        }}
                        className={`aspect-square rounded-lg text-sm font-medium ${
                          isSelected ? "bg-primary text-white" : ""
                        } ${
                          isAvailable && !isPast && !isSelected
                            ? "hover:bg-secondary"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedDate && (
                <div>
                  <p className="text-sm font-medium text-foreground mb-2">Available times</p>
                  {availableTimes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No times on this date.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {availableTimes.map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setSelectedTime(time)}
                          className={`py-2 px-3 rounded-lg text-sm font-medium border ${
                            selectedTime === time
                              ? "bg-primary text-white border-primary"
                              : "border-border hover:border-primary"
                          }`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {error && (
            <p className="text-sm text-destructive bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-2 px-5 py-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 border border-border text-sm font-medium py-2.5 rounded-lg hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedDate || !selectedTime || isPending || isLoading}
            onClick={() => {
              if (selectedDate && selectedTime) onConfirm(selectedDate, selectedTime);
            }}
            className="flex-1 bg-primary text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Save new time
          </button>
        </div>
      </div>
    </div>
  );
}
