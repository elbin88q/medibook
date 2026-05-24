import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router";
import {
  Star,
  Clock,
  Video,
  Building2,
  Shield,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowLeft,
} from "lucide-react";
import { useBookAppointment, useDoctor } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";
import PersonAvatar from "../../components/PersonAvatar";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type DoctorDetail = {
  id: number;
  name: string;
  specialty: string;
  qualifications?: string;
  ahpra?: string;
  rating: number;
  reviews: number;
  location: string;
  address?: string;
  about?: string;
  specializations?: string[];
  languages?: string[];
  fees?: Record<string, string>;
  initials?: string;
  availableTimes?: Record<string, string[]>;
};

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

export default function DashboardBookDoctor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useDoctor(id);
  const bookAppointment = useBookAppointment();
  const doctor = data as DoctorDetail | undefined;
  const availableTimesMap = doctor?.availableTimes ?? {};

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [consultType, setConsultType] = useState<"in-person" | "telehealth">("in-person");

  const calDays = getCalendarDays(calYear, calMonth);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [bookError, setBookError] = useState<string | null>(null);

  function handleBook() {
    if (!doctor || !selectedDate || !selectedTime) return;
    setBookError(null);
    bookAppointment.mutate(
      {
        doctor_id: doctor.id,
        date: selectedDate,
        time: selectedTime,
        type: consultType,
      },
      {
        onSuccess: (appt) => {
          navigate(`/dashboard/booking-confirmation/${appt.id}`);
        },
        onError: (err: Error) => {
          setBookError(err.message || "That time is no longer available.");
        },
      }
    );
  }

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError || !doctor) return <QueryError onRetry={() => refetch()} message="Could not load doctor profile." />;

  const fees = doctor.fees ?? { standard: "Bulk Billing", telehealth: "Bulk Billing" };
  const availableTimes = selectedDate ? (availableTimesMap[selectedDate] || []) : [];

  return (
    <div className="max-w-6xl mx-auto">
      <Link
        to="/dashboard/find-doctors"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to find doctors
      </Link>

      <h1 className="text-2xl font-bold text-foreground mb-1">Book appointment</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Available dates and times are Monday–Friday only, matching this doctor&apos;s saved working hours.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <div className="flex gap-4">
              <PersonAvatar name={doctor.name} seed={doctor.id} size="lg" />
              <div>
                <h2 className="text-xl font-bold text-foreground">{doctor.name}</h2>
                <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                <div className="flex items-center gap-1 mt-1.5">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="text-sm font-semibold">{doctor.rating}</span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              <Shield className="w-4 h-4 text-green-600 shrink-0" />
              <p className="text-xs font-semibold text-green-700">AHPRA {doctor.ahpra}</p>
            </div>
            <p className="text-sm text-muted-foreground mt-3">{doctor.location}</p>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-5">
          <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
            <h2 className="font-semibold text-foreground mb-3">Consultation type</h2>
            <div className="flex bg-muted rounded-lg p-1">
              <button type="button" onClick={() => setConsultType("in-person")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium ${consultType === "in-person" ? "bg-white shadow-sm" : ""}`}>
                <Building2 className="w-4 h-4" /> In-Person
              </button>
              <button type="button" onClick={() => setConsultType("telehealth")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium ${consultType === "telehealth" ? "bg-white shadow-sm" : ""}`}>
                <Video className="w-4 h-4" /> Telehealth
              </button>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-foreground">{MONTHS[calMonth]} {calYear}</h2>
              <div className="flex gap-1">
                <button type="button" onClick={() => { if (calMonth === 0) { setCalYear((y) => y - 1); setCalMonth(11); } else setCalMonth((m) => m - 1); setSelectedDate(null); setSelectedTime(null); }} className="p-1.5 rounded-lg hover:bg-muted"><ChevronLeft className="w-4 h-4" /></button>
                <button type="button" onClick={() => { if (calMonth === 11) { setCalYear((y) => y + 1); setCalMonth(0); } else setCalMonth((m) => m + 1); setSelectedDate(null); setSelectedTime(null); }} className="p-1.5 rounded-lg hover:bg-muted"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-2">{DAYS.map((d) => <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {calDays.map((day, i) => {
                if (!day) return <div key={i} />;
                const dateKey = toDateKey(calYear, calMonth, day);
                const isAvailable = dateKey in availableTimesMap;
                const isSelected = selectedDate === dateKey;
                const isPast = new Date(dateKey) < today;
                return (
                  <button key={i} type="button" disabled={!isAvailable || isPast} onClick={() => { setSelectedDate(dateKey); setSelectedTime(null); }}
                    className={`aspect-square rounded-lg text-sm font-medium ${isSelected ? "bg-primary text-white" : ""} ${isAvailable && !isPast && !isSelected ? "hover:bg-secondary" : "opacity-40 cursor-not-allowed"}`}>
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedDate && (
            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <h2 className="font-semibold text-foreground mb-3">Available times</h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {availableTimes.map((time: string) => (
                  <button key={time} type="button" onClick={() => setSelectedTime(time)}
                    className={`py-2 px-3 rounded-lg text-sm font-medium border ${selectedTime === time ? "bg-primary text-white border-primary" : "border-border hover:border-primary"}`}>
                    {time}
                  </button>
                ))}
              </div>
            </div>
          )}

          {bookError && (
            <p className="text-sm text-destructive bg-red-50 border border-red-200 rounded-lg px-4 py-2">
              {bookError}
            </p>
          )}

          {selectedDate && selectedTime && (
            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <button type="button" onClick={handleBook} disabled={bookAppointment.isPending}
                className="w-full bg-primary text-white font-semibold py-3 rounded-xl hover:bg-blue-700 disabled:opacity-60 flex items-center justify-center gap-2">
                <Check className="w-4 h-4" />
                {bookAppointment.isPending ? "Booking…" : "Confirm booking"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
