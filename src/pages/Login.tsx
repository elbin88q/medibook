import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth, dashboardPathForRole } from "../context/AuthContext";
import type { ApiError } from "../lib/api";
import type { UserRole } from "../lib/types";

type Tab = "patient" | "doctor" | "admin";
type Mode = "login" | "register" | "forgot";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, registerPatient } = useAuth();
  const [tab, setTab] = useState<Tab>("patient");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [passwordStrength, setPasswordStrength] = useState(0);

  const returnPath = (location.state as { from?: string })?.from;
  const isBookingReturn = returnPath?.startsWith("/dashboard/book");

  useEffect(() => {
    if (isBookingReturn) setTab("patient");
  }, [isBookingReturn]);

  function checkStrength(val: string) {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    setPasswordStrength(score);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        if (tab !== "patient") {
          setError("Only patients can create an account here. Doctors should apply via Apply as Doctor.");
          return;
        }
        const res = await registerPatient({ name, email, password, phone });
        setInfo(res.message);
        setMode("login");
        return;
      }

      const authUser = await login(email, password, tab as UserRole);
      const from = (location.state as { from?: string })?.from;
      const bookingReturn = from?.startsWith("/dashboard/book");

      if (bookingReturn && authUser.role !== "patient") {
        setError("Only patient accounts can book appointments. Please sign in as a patient.");
        return;
      }

      if (bookingReturn && authUser.role === "patient") {
        navigate(from!);
        return;
      }

      navigate(from || dashboardPathForRole(authUser.role));
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "patient", label: "Patient" },
    { key: "doctor", label: "Doctor" },
    { key: "admin", label: "Admin" },
  ];

  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["", "bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-green-500"];
  const canRegister = tab === "patient" && mode === "register";

  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-1/2 bg-accent text-white flex-col justify-between p-12">
        <BrandLogo to="/" variant="onDark" />

        <div>
          <h2 className="text-3xl font-bold mb-4 leading-tight">
            Australia's most trusted GP booking platform
          </h2>
          <ul className="space-y-3">
            {[
              "AHPRA-verified doctors only",
              "Bulk billing & telehealth options",
              "Instant appointment confirmation",
              "Secure & private consultations",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-white/80 text-sm">
                <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-white/40">
          Trusted by 180,000+ patients across Australia
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandLogo to="/" />
          </div>

          <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
            {mode === "forgot" ? (
              <>
                <h1 className="text-2xl font-bold text-foreground mb-1">Reset password</h1>
                <p className="text-sm text-muted-foreground mb-6">
                  Enter your email and we'll send a reset link.
                </p>
                <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setMode("login"); }}>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Email address</label>
                    <input
                      type="email"
                      className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                      placeholder="you@example.com"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    Send Reset Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Back to login
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="flex bg-muted rounded-lg p-1 mb-6">
                  {tabs.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => { setTab(t.key); setMode("login"); setError(""); }}
                      className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all ${
                        tab === t.key
                          ? "bg-white text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <h1 className="text-2xl font-bold text-foreground mb-1">
                  {mode === "login" ? "Welcome back" : "Create patient account"}
                </h1>
                <p className="text-sm text-muted-foreground mb-6">
                  {mode === "login"
                    ? isBookingReturn
                      ? "Sign in as a patient to complete your booking securely."
                      : `Sign in as ${tab === "doctor" ? "a doctor" : tab === "admin" ? "administrator" : "a patient"}`
                    : "Register as a patient. An administrator must approve your account before you can sign in."}
                </p>
                {isBookingReturn && mode === "login" && tab !== "patient" && (
                  <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
                    Booking requires a patient account. Switch to the Patient tab.
                  </p>
                )}

                {tab === "doctor" && mode === "login" && (
                  <p className="text-sm text-muted-foreground mb-4 bg-muted rounded-lg px-3 py-2">
                    New doctor?{" "}
                    <Link to="/apply-doctor" className="text-primary font-medium hover:underline">
                      Apply as a doctor
                    </Link>
                  </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {canRegister && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-1.5">Full name</label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-1.5">Phone number</label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Email address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                      placeholder="you@example.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); if (canRegister) checkStrength(e.target.value); }}
                        className="w-full px-3 py-2.5 pr-10 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-background"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {canRegister && password && (
                      <div className="mt-2">
                        <div className="flex gap-1 mb-1">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                i <= passwordStrength ? strengthColors[passwordStrength] : "bg-border"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {strengthLabels[passwordStrength]} password
                        </p>
                      </div>
                    )}
                  </div>

                  {mode === "login" && (
                    <div className="flex items-center justify-between text-sm">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" className="rounded" />
                        <span className="text-muted-foreground">Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {info && (
                    <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{info}</p>
                  )}
                  {error && (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors text-sm mt-2 disabled:opacity-60"
                  >
                    {submitting ? "Please wait…" : mode === "login" ? "Sign in" : "Submit registration"}
                  </button>
                </form>

                {tab === "patient" && (
                  <p className="text-center text-sm text-muted-foreground mt-5">
                    {mode === "login" ? (
                      <>
                        Don't have an account?{" "}
                        <button type="button" onClick={() => setMode("register")} className="text-primary font-medium hover:underline">
                          Create account
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{" "}
                        <button type="button" onClick={() => setMode("login")} className="text-primary font-medium hover:underline">
                          Sign in
                        </button>
                      </>
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
