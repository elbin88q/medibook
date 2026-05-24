import { Link, useParams } from "react-router";
import { Star, Building2, Shield, Lock } from "lucide-react";
import { useDoctor } from "../hooks";
import { QueryError, QueryLoading } from "../components/QueryState";
import PersonAvatar from "../components/PersonAvatar";
import { loginStateForBooking } from "../lib/dashboardPaths";

export default function DoctorProfile() {
  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useDoctor(id);
  const doctor = data as {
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
    initials?: string;
  } | undefined;

  if (isLoading) return <QueryLoading rows={4} />;
  if (isError || !doctor) return <QueryError onRetry={() => refetch()} message="Could not load doctor profile." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
        <div className="flex gap-4 mb-6">
          <PersonAvatar name={doctor.name} seed={doctor.id} size="lg" className="!w-24 !h-24 !text-xl" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">{doctor.name}</h1>
            <p className="text-muted-foreground">{doctor.specialty}</p>
            <p className="text-sm text-muted-foreground">{doctor.qualifications}</p>
            <div className="flex items-center gap-1 mt-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="font-semibold">{doctor.rating}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-4">
          <Shield className="w-4 h-4 text-green-600" />
          <span className="text-sm text-green-700 font-medium">AHPRA verified — {doctor.ahpra}</span>
        </div>

        <div className="flex items-start gap-2 text-sm text-muted-foreground mb-6">
          <Building2 className="w-4 h-4 mt-0.5 text-primary shrink-0" />
          <div>
            <p className="font-medium text-foreground">{doctor.location}</p>
            <p>{doctor.address}</p>
          </div>
        </div>

        {doctor.about && (
          <p className="text-sm text-muted-foreground leading-relaxed mb-8">{doctor.about}</p>
        )}

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex gap-3">
          <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-foreground text-sm">Sign in required to book</p>
            <p className="text-sm text-muted-foreground mt-1">
              For your security, appointments can only be booked while logged in as a patient.
            </p>
            <Link
              to="/login"
              state={loginStateForBooking(doctor.id)}
              className="inline-block mt-4 bg-primary text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700"
            >
              Log in to book
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
