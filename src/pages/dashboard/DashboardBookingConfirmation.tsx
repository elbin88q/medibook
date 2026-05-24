import { Link, useParams } from "react-router";
import { CheckCircle2, Calendar, Clock, MapPin, Video, Mail, CalendarPlus } from "lucide-react";
import { useAppointmentDetail } from "../../hooks";
import { formatAppointmentType, isTelehealthType } from "../../lib/appointmentFormat";
import { QueryError, QueryLoading } from "../../components/QueryState";

function feeLabel(fee?: number): string {
  if (fee == null || fee <= 0) return "Bulk Billing";
  return `$${Number(fee).toFixed(2)}`;
}

export default function DashboardBookingConfirmation() {
  const { id } = useParams();
  const { data: appt, isLoading, isError, refetch } = useAppointmentDetail(id);

  if (id && isLoading) return <QueryLoading rows={4} />;
  if (id && (isError || !appt)) {
    return <QueryError onRetry={() => refetch()} message="Could not load booking details." />;
  }

  if (!id || !appt) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <p className="text-muted-foreground text-sm">No booking selected.</p>
        <Link to="/dashboard/appointments" className="text-primary text-sm font-medium mt-2 inline-block hover:underline">
          View my appointments
        </Link>
      </div>
    );
  }

  const tele = isTelehealthType(appt.type);
  const typeLabel = formatAppointmentType(appt.type);
  const dateText = appt.dateLabel ?? appt.date;

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Booking confirmed</h1>
        <p className="text-muted-foreground mt-1 text-sm">Your appointment is saved in your account.</p>
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-5 text-center">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Reference number</p>
        <p className="text-xl font-bold text-primary font-mono">{appt.reference}</p>
        <p className="text-[11px] text-muted-foreground mt-1">Keep this for your records</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6 shadow-sm space-y-3 text-sm">
        <p>
          <span className="text-muted-foreground">Doctor:</span> <strong>{appt.doctor}</strong>
        </p>
        <p className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary shrink-0" />
          {dateText}
        </p>
        <p className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary shrink-0" />
          {appt.time}
        </p>
        <p className="flex items-center gap-2">
          {tele ? <Video className="w-4 h-4 shrink-0" /> : <MapPin className="w-4 h-4 shrink-0" />}
          {typeLabel}
        </p>
        <p className="text-green-700 font-semibold">{feeLabel(appt.fee)}</p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm">
        <p className="flex items-center gap-2 text-primary">
          <Mail className="w-4 h-4 shrink-0" />
          Confirmation saved to your notifications. Your doctor may message you in Telehealth before your visit.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Link
          to="/dashboard/appointments"
          className="w-full text-center bg-white border border-border text-foreground font-semibold py-3 rounded-xl hover:bg-muted text-sm"
        >
          View my appointments
        </Link>
        <Link
          to="/dashboard/find-doctors"
          className="w-full flex items-center justify-center gap-2 border border-border font-medium py-3 rounded-xl hover:bg-muted text-sm"
        >
          <CalendarPlus className="w-4 h-4" />
          Book another
        </Link>
        <Link to="/dashboard" className="w-full text-center text-sm text-muted-foreground hover:text-primary py-2">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
