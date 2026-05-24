import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { CheckCircle2, Calendar, Clock, MapPin, Video, Mail, MessageSquare, CalendarPlus } from "lucide-react";
import PersonAvatar from "../components/PersonAvatar";

type LastBooking = {
  reference: string;
  doctor: string;
  doctorId?: number;
  specialty: string;
  date: string;
  time: string;
  duration: string;
  type: string;
  clinic: string;
  address: string;
  fee: string;
  image?: string;
};

const DEFAULT_BOOKING: LastBooking = {
  reference: "—",
  doctor: "Your doctor",
  specialty: "General Practitioner",
  date: "—",
  time: "—",
  duration: "15 minutes",
  type: "In-Person",
  clinic: "—",
  address: "—",
  fee: "Bulk Billing",
};

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const [booking, setBooking] = useState<LastBooking>(DEFAULT_BOOKING);

  useEffect(() => {
    const raw = sessionStorage.getItem("lastBooking");
    if (raw) {
      try {
        setBooking({ ...DEFAULT_BOOKING, ...JSON.parse(raw) });
      } catch {
        /* ignore */
      }
      sessionStorage.removeItem("lastBooking");
    }
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg">
        {/* Success icon */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative mb-4">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <div className="absolute inset-0 bg-green-100 rounded-full animate-ping opacity-30" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Booking Confirmed!</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Your appointment has been successfully booked.
          </p>
        </div>

        {/* Booking reference */}
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-5 text-center">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Booking Reference</p>
          <p className="text-xl font-bold text-primary font-mono">{booking.reference}</p>
        </div>

        {/* Appointment details */}
        <div className="bg-card border border-border rounded-xl p-6 mb-5 shadow-sm">
          {/* Doctor */}
          <div className="flex items-center gap-4 pb-5 border-b border-border mb-5">
            <PersonAvatar name={booking.doctor} seed={booking.doctorId ?? booking.doctor} size="md" className="!w-14 !h-14" />
            <div>
              <h3 className="font-semibold text-foreground">{booking.doctor}</h3>
              <p className="text-sm text-muted-foreground">{booking.specialty}</p>
              <span className="inline-block text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 mt-1 font-medium">
                AHPRA Verified
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Date</p>
                <p className="font-medium text-foreground">{booking.date}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Time</p>
                <p className="font-medium text-foreground">{booking.time} ({booking.duration})</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                {booking.type === "Telehealth" ? (
                  <Video className="w-4 h-4 text-primary" />
                ) : (
                  <MapPin className="w-4 h-4 text-primary" />
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Consultation Type</p>
                <p className="font-medium text-foreground">{booking.type}</p>
                <p className="text-xs text-muted-foreground">{booking.address}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-border flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Consultation fee</span>
            <span className="text-sm font-semibold text-green-700">{booking.fee}</span>
          </div>
        </div>

        {/* Confirmation notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <Mail className="w-4 h-4" />
            Confirmation sent to your email
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <MessageSquare className="w-4 h-4" />
            SMS reminder set for 2 hours before
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full bg-primary text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors text-sm"
          >
            Go to Dashboard
          </button>
          <button
            onClick={() => navigate("/search")}
            className="w-full flex items-center justify-center gap-2 border border-border text-foreground font-medium py-3 rounded-xl hover:bg-muted transition-colors text-sm"
          >
            <CalendarPlus className="w-4 h-4" />
            Book Another Appointment
          </button>
        </div>
      </div>
    </div>
  );
}
