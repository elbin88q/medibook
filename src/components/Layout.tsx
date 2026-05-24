import { Outlet, Link, useLocation } from "react-router";
import { useState } from "react";
import { Menu, X, CalendarHeart } from "lucide-react";
import { useAuth, dashboardPathForRole } from "../context/AuthContext";
import BrandLogo from "./BrandLogo";

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  const findDoctorsHref =
    user?.role === "patient" ? "/dashboard/find-doctors" : "/search";

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Find Doctors", href: findDoctorsHref },
    { label: "Apply as Doctor", href: "/apply-doctor" },
    { label: "About", href: "/about" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <BrandLogo to="/" />

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-6">
              {navLinks.map((l) => (
                <Link
                  key={l.href}
                  to={l.href}
                  className={`text-sm font-medium transition-colors ${
                    location.pathname === l.href
                      ? "text-primary"
                      : "text-foreground hover:text-primary"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>

            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <Link
                  to={dashboardPathForRole(user.role)}
                  className="bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  My Dashboard
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Log in
                </Link>
              )}
            </div>

            {/* Mobile menu btn */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-muted transition-colors"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-white px-4 py-4 space-y-1">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                to={l.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-foreground hover:text-primary"
              >
                {l.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-border mt-2">
              <Link
                to={user ? dashboardPathForRole(user.role) : "/login"}
                onClick={() => setMobileOpen(false)}
                className="block text-center py-2.5 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-blue-700"
              >
                {user ? "My Dashboard" : "Log in"}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-accent text-accent-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <CalendarHeart className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-lg text-white">MediBook GP</span>
              </div>
              <p className="text-sm text-white/60 leading-relaxed">
                Connecting Australians with trusted GPs. Bulk billing options available.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wide">For Patients</h4>
              <ul className="space-y-2">
                {["Find a Doctor", "Book Appointment", "Telehealth", "Medical Records", "Prescriptions"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-sm text-white/60 hover:text-white transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wide">For Doctors</h4>
              <ul className="space-y-2">
                {["Join MediBook", "Practice Tools", "AHPRA Verification", "Billing Support"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-sm text-white/60 hover:text-white transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wide">Legal</h4>
              <ul className="space-y-2">
                {["Privacy Policy", "Terms of Service", "AHPRA Compliance", "Cookie Policy"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-sm text-white/60 hover:text-white transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-sm text-white/40">
            <span>© 2026 MediBook GP Pty Ltd. ABN 12 345 678 901.</span>
            <span>All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
