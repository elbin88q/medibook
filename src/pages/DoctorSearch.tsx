import { useState } from "react";
import { Link, Navigate, useSearchParams, type To } from "react-router";
import { useAuth } from "../context/AuthContext";
import { loginStateForBooking, patientBookPath } from "../lib/dashboardPaths";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../lib/api";
import type { PaginatedDoctors } from "../lib/types";
import { QueryError, QueryLoading } from "../components/QueryState";
import PersonAvatar from "../components/PersonAvatar";
import {
  Search,
  MapPin,
  Star,
  Clock,
  Video,
  ChevronDown,
  Filter,
  Grid3X3,
  List,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

type SortKey = "rating" | "available" | "name";

export default function DoctorSearch({ embedded = false }: { embedded?: boolean }) {
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();

  if (!embedded && !authLoading && user?.role === "patient") {
    const q = searchParams.get("q");
    const suffix = q ? `?q=${encodeURIComponent(q)}` : "";
    return <Navigate to={`/dashboard/find-doctors${suffix}`} replace />;
  }

  const bookLink = (doctorId: number): To =>
    embedded
      ? patientBookPath(doctorId)
      : ({ pathname: "/login", state: loginStateForBooking(doctorId) } as To);
  const profileLink = (doctorId: number) => (embedded ? patientBookPath(doctorId) : `/doctor/${doctorId}`);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [filters, setFilters] = useState({
    bulkBilling: false,
    telehealth: false,
    availableToday: false,
  });
  const [doctorGender, setDoctorGender] = useState<"" | "male" | "female">("");
  const [sort, setSort] = useState<SortKey>("rating");
  const [view, setView] = useState<"grid" | "list">("list");
  const [page, setPage] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const perPage = 4;

  function toggle(key: keyof typeof filters) {
    setFilters((f) => ({ ...f, [key]: !f[key] }));
    setPage(1);
  }

  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    sort,
    ...(query ? { q: query } : {}),
    ...(filters.bulkBilling ? { bulk_billing: "1" } : {}),
    ...(filters.telehealth ? { telehealth: "1" } : {}),
    ...(doctorGender ? { gender: doctorGender } : {}),
    ...(filters.availableToday ? { available_today: "1" } : {}),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["doctors", params.toString()],
    queryFn: () => apiGet<PaginatedDoctors>(`/doctors?${params}`),
  });

  const paginated = data?.data ?? [];
  const totalPages = data?.meta.last_page ?? 1;

  const FilterPanel = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Quick Filters</h3>
        <div className="space-y-2">
          {([["bulkBilling", "Bulk Billing"], ["telehealth", "Telehealth"], ["availableToday", "Available Today"]] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={filters[key]}
                onChange={() => toggle(key)}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30"
              />
              <span className="text-sm text-foreground group-hover:text-primary transition-colors">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Consultation Type</h3>
        <div className="space-y-2">
          {["In-Person", "Telehealth Only"].map((item) => (
            <label key={item} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="consult" className="text-primary" />
              <span className="text-sm text-foreground">{item}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Rating</h3>
        <div className="space-y-2">
          {["4.5+", "4.0+", "Any"].map((r) => (
            <label key={r} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="rating" className="text-primary" defaultChecked={r === "Any"} />
              <span className="text-sm text-foreground">{r === "Any" ? "Any rating" : `${r} stars`}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground mb-3">Doctor gender</h3>
        <div className="space-y-2">
          {[
            { value: "", label: "Any" },
            { value: "female", label: "Female" },
            { value: "male", label: "Male" },
          ].map(({ value, label }) => (
            <label key={value || "any"} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="doctorGender"
                checked={doctorGender === value}
                onChange={() => {
                  setDoctorGender(value as "" | "male" | "female");
                  setPage(1);
                }}
                className="text-primary"
              />
              <span className="text-sm text-foreground">{label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className={embedded ? "w-full" : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"}>
      {/* Search bar */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-all">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, suburb, or specialisation..."
            className="flex-1 text-sm outline-none bg-transparent placeholder:text-muted-foreground text-foreground"
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-xl text-sm font-medium text-foreground hover:bg-muted transition-colors"
        >
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters — desktop */}
        <aside className="hidden lg:block w-60 shrink-0">
          <div className={`bg-card border border-border rounded-xl p-5 shadow-sm sticky ${embedded ? "top-4" : "top-20"}`}>
            <h2 className="text-base font-semibold text-foreground mb-5">Filters</h2>
            <FilterPanel />
          </div>
        </aside>

        {/* Mobile filter panel */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
            <div className="absolute right-0 top-0 bottom-0 w-72 bg-card shadow-xl p-6 overflow-y-auto">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-foreground">Filters</h2>
                <button onClick={() => setSidebarOpen(false)}>
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <FilterPanel />
            </div>
          </div>
        )}

        {/* Results */}
        <div className="flex-1 min-w-0">
          {/* Results header */}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{data?.meta.total ?? 0}</span> doctors found
            </p>
            <div className="flex items-center gap-3">
              {/* Sort */}
              <div className="relative flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 text-sm text-foreground">
                <span className="text-muted-foreground text-xs">Sort:</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="bg-transparent outline-none text-sm font-medium cursor-pointer"
                >
                  <option value="rating">Highest Rated</option>
                  <option value="available">Available Today</option>
                  <option value="name">Name A-Z</option>
                </select>
              </div>

              {/* View toggle */}
              <div className="flex border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setView("list")}
                  className={`p-2 ${view === "list" ? "bg-primary text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setView("grid")}
                  className={`p-2 ${view === "grid" ? "bg-primary text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {isLoading && <QueryLoading rows={4} />}
          {isError && <QueryError onRetry={() => refetch()} />}

          {/* Doctor cards */}
          <div className={view === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "space-y-4"}>
            {!isLoading && !isError && paginated.map((doc) => (
              <div
                key={doc.id}
                className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden"
              >
                <div className={`p-5 ${view === "list" ? "flex gap-5" : ""}`}>
                  <PersonAvatar
                    name={doc.name}
                    seed={doc.id}
                    size={view === "list" ? "lg" : "md"}
                    className={view === "list" ? "" : "mb-4"}
                  />

                  <div className="flex-1 min-w-0">
                    <div className={view === "list" ? "flex items-start justify-between gap-4 flex-wrap" : ""}>
                      <div>
                        <h3 className="font-semibold text-foreground">{doc.name}</h3>
                        <p className="text-sm text-muted-foreground">{doc.specialty}</p>

                        <div className="flex items-center gap-1 mt-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span className="text-sm font-semibold text-foreground">{doc.rating}</span>
                        </div>

                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <MapPin className="w-3.5 h-3.5" /> {doc.location}
                        </div>
                      </div>

                      {view === "list" && (
                        <div className="shrink-0 text-right hidden sm:block">
                          <p className="text-sm font-semibold text-foreground">{doc.fee}</p>
                          <div className="flex items-center gap-1 text-xs text-green-700 mt-0.5 justify-end">
                            <Clock className="w-3.5 h-3.5" />
                            {doc.nextAvailable}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {doc.bulkBilling && <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-medium">Bulk Billing</span>}
                      {doc.telehealth && <span className="text-xs bg-blue-50 text-primary border border-blue-200 px-2 py-0.5 rounded-full font-medium">Telehealth</span>}
                      {doc.female && <span className="text-xs bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full font-medium">Female GP</span>}
                      {doc.availableToday && <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-medium">Available Today</span>}
                    </div>

                    <p className="text-xs text-muted-foreground mt-2">
                      Languages: {doc.languages.join(", ")}
                    </p>

                    {view === "list" && (
                      <div className="mt-4 flex gap-3">
                        <Link
                          to={bookLink(doc.id)}
                          className="bg-primary text-white text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          {embedded ? "Book appointment" : "Log in to book"}
                        </Link>
                        <Link
                          to={profileLink(doc.id)}
                          className="border border-border text-foreground text-sm font-medium px-5 py-2 rounded-lg hover:bg-muted transition-colors"
                        >
                          {embedded ? "Select & book" : "View profile"}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {view === "grid" && (
                  <div className="px-5 pb-5">
                    <Link
                      to={bookLink(doc.id)}
                      className="block text-center bg-primary text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      {embedded ? "Book appointment" : "Log in to book"}
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>

          {!isLoading && !isError && paginated.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium text-foreground">No doctors found</p>
              <p className="text-sm mt-1">Try adjusting your search or filters</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                    p === page
                      ? "bg-primary text-white"
                      : "border border-border hover:bg-muted text-foreground"
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
