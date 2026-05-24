import DoctorSearch from "../DoctorSearch";

export default function DashboardFindDoctors() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Find Doctors</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Search, filter, and book appointments — all within your secure patient dashboard.
        </p>
      </div>
      <DoctorSearch embedded />
    </div>
  );
}
