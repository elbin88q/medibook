import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { loginStateForBooking } from "../lib/dashboardPaths";
import { useDoctors } from "../hooks";
import type { DoctorListItem } from "../lib/types";
import { QueryError, QueryLoading } from "../components/QueryState";
import PersonAvatar from "../components/PersonAvatar";
import {
  Search,
  MapPin,
  Star,
  Clock,
  Shield,
  Video,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Heart,
  Stethoscope,
  CalendarCheck,
} from "lucide-react";

const BENEFITS = [
  {
    icon: Shield,
    title: "AHPRA Verified Doctors",
    desc: "Every GP on MediBook is verified with the Australian Health Practitioner Regulation Agency.",
  },
  {
    icon: Clock,
    title: "Book in Under 60 Seconds",
    desc: "See real-time availability and confirm your appointment instantly — no phone queues.",
  },
  {
    icon: Video,
    title: "Telehealth Anywhere",
    desc: "See your GP from the comfort of home via secure, encrypted video consultation.",
  },
  {
    icon: CreditCard,
    title: "Bulk Billing Options",
    desc: "Filter for bulk billing GPs and pay nothing out of pocket for eligible consultations.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Search for a GP",
    desc: "Enter your suburb, doctor name, or specialisation. Use filters to narrow by bulk billing, gender, and more.",
  },
  {
    step: "02",
    title: "Choose a Time Slot",
    desc: "View real-time availability on each GP's profile calendar and pick a time that suits you.",
  },
  {
    step: "03",
    title: "Confirm Your Booking",
    desc: "Get an instant confirmation via email and SMS with all your appointment details.",
  },
];

const TESTIMONIALS = [
  {
    name: "Rachel T.",
    suburb: "Randwick, NSW",
    text: "Found a bulk billing GP within two minutes. Booked same-day and the whole process was seamless.",
    rating: 5,
  },
  {
    name: "Marcus L.",
    suburb: "Brunswick, VIC",
    text: "The telehealth feature is incredible. Spoke to my GP during lunch from the office — no time off needed.",
    rating: 5,
  },
  {
    name: "Amara O.",
    suburb: "West End, QLD",
    text: "I needed a female GP who speaks Hindi. MediBook found Dr. Sharma instantly. Absolute lifesaver.",
    rating: 5,
  },
];

const FILTER_CHIPS = [
  { label: "Bulk Billing", key: "bulkBilling" },
  { label: "Telehealth", key: "telehealth" },
  { label: "Available Today", key: "availableToday" },
];

export default function Landing() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const { data, isLoading, isError, refetch } = useDoctors({ per_page: "3" });
  const doctors = (data?.data ?? []) as DoctorListItem[];

  function toggleFilter(key: string) {
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
    );
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  }

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-accent via-[#1e4a73] to-[#1565C0] text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Over 2,400 GPs available across Australia
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-4">
            Book Trusted Doctors
            <br />
            <span className="text-blue-300">Online</span>
          </h1>
          <p className="text-lg text-white/75 mb-10 max-w-xl mx-auto">
            Find bulk billing GPs, telehealth, and specialist referrals near you. Instant booking, no waiting on hold.
          </p>

          {/* Search bar */}
          <form
            onSubmit={handleSearch}
            className="bg-white rounded-xl shadow-2xl p-2 flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto"
          >
            <div className="flex items-center gap-2 flex-1 px-3">
              <MapPin className="w-5 h-5 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Suburb, doctor name, or specialisation..."
                className="flex-1 text-foreground text-sm outline-none bg-transparent placeholder:text-muted-foreground py-2"
              />
            </div>
            <button
              type="submit"
              className="bg-primary text-white font-semibold px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 justify-center shrink-0"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
          </form>

          {/* Filter chips */}
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            {FILTER_CHIPS.map((chip) => (
              <button
                key={chip.key}
                onClick={() => toggleFilter(chip.key)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                  activeFilters.includes(chip.key)
                    ? "bg-white text-accent border-white"
                    : "bg-white/10 text-white border-white/25 hover:bg-white/20"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { label: "Active GPs", value: "2,400+" },
            { label: "Bookings Made", value: "180k+" },
            { label: "Avg. Booking Time", value: "< 60s" },
            { label: "Patient Satisfaction", value: "98%" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-2xl font-bold text-accent">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured doctors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Featured GPs Near You</h2>
            <p className="text-muted-foreground mt-1">Highly rated, verified doctors available this week</p>
          </div>
          <Link
            to="/search"
            className="hidden sm:flex items-center gap-1 text-primary font-medium text-sm hover:gap-2 transition-all"
          >
            View all <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading && <div className="col-span-full"><QueryLoading rows={3} /></div>}
          {isError && <div className="col-span-full"><QueryError onRetry={() => refetch()} /></div>}
          {!isLoading && !isError && doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-card rounded-xl border border-border shadow-sm hover:shadow-md transition-shadow overflow-hidden"
            >
              <div className="p-5 flex gap-4">
                <PersonAvatar name={doc.name} seed={doc.id} size="md" />
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground text-sm leading-snug">{doc.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{doc.specialty}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-xs font-semibold text-foreground">{doc.rating}</span>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5" />
                  {doc.location}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="w-3.5 h-3.5 text-green-600" />
                  <span className="text-green-700 font-medium">Next: {doc.nextAvailable}</span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {doc.bulkBilling && (
                    <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-medium border border-green-200">
                      Bulk Billing
                    </span>
                  )}
                  {doc.telehealth && (
                    <span className="text-xs bg-blue-50 text-primary px-2 py-0.5 rounded-full font-medium border border-blue-200">
                      Telehealth
                    </span>
                  )}
                  {doc.female && (
                    <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full font-medium border border-purple-200">
                      Female GP
                    </span>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5">
                <Link
                  to="/login"
                  state={loginStateForBooking(doc.id)}
                  className="block text-center bg-primary text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Log in to book
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 text-center sm:hidden">
          <Link to="/search" className="text-primary font-medium text-sm flex items-center gap-1 justify-center">
            View all doctors <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-secondary py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Why Patients Choose MediBook</h2>
            <p className="text-muted-foreground mt-2">Simple, trusted, and built for Australia's healthcare system</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BENEFITS.map((b) => (
              <div key={b.title} className="bg-card rounded-xl p-6 border border-border">
                <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center mb-4 border border-border">
                  <b.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{b.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">How MediBook Works</h2>
            <p className="text-muted-foreground mt-2">Book a GP appointment in three steps</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.step} className="relative">
                <div className="flex flex-col items-center text-center">
                  <div className="w-14 h-14 rounded-full bg-accent text-white font-bold text-lg flex items-center justify-center mb-4">
                    {step.step}
                  </div>
                  {i < HOW_IT_WORKS.length - 1 && (
                    <div className="hidden md:block absolute top-7 left-[calc(50%+3.5rem)] right-0 h-px bg-border" />
                  )}
                  <h3 className="font-semibold text-foreground mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-muted py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Patients Love MediBook</h2>
            <p className="text-muted-foreground mt-2">Real experiences from real patients across Australia</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-card rounded-xl p-6 border border-border shadow-sm">
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-foreground leading-relaxed mb-4">"{t.text}"</p>
                <div>
                  <p className="font-semibold text-sm text-foreground">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.suburb}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-primary text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <Heart className="w-10 h-10 mx-auto mb-4 text-blue-200" />
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">Ready to see a doctor?</h2>
          <p className="text-white/75 mb-7">
            Join over 180,000 Australians who book with MediBook every month.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/search"
              className="bg-white text-primary font-semibold px-6 py-3 rounded-lg hover:bg-blue-50 transition-colors flex items-center gap-2 justify-center"
            >
              Find a Doctor <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="bg-white/10 border border-white/30 text-white font-semibold px-6 py-3 rounded-lg hover:bg-white/20 transition-colors"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
