import { useState } from "react";
import { Link } from "react-router";
import { CalendarHeart, Upload, FileText, CheckCircle2 } from "lucide-react";
import { apiPost } from "../lib/api";
import type { ApiError } from "../lib/api";

export default function ApplyDoctor() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<"" | "male" | "female">("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [ahpra, setAhpra] = useState("");
  const [specialty, setSpecialty] = useState("General Practitioner");
  const [coverLetter, setCoverLetter] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [documents, setDocuments] = useState<FileList | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!gender) {
      setError("Please select your gender (male or female).");
      return;
    }
    if (!resume) {
      setError("Please upload your resume (PDF or Word).");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      fd.append("gender", gender);
      fd.append("password", password);
      if (phone) fd.append("phone", phone);
      fd.append("ahpra", ahpra);
      fd.append("specialty", specialty);
      if (coverLetter) fd.append("cover_letter", coverLetter);
      fd.append("resume", resume);
      if (documents) {
        Array.from(documents).forEach((file, i) => fd.append(`documents[${i}]`, file));
      }
      const res = await apiPost<{ message: string }>("/auth/apply-doctor", fd);
      setSuccess(res.message);
    } catch (err) {
      setError((err as ApiError).message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 mb-8 text-accent font-bold">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <CalendarHeart className="w-4 h-4 text-white" />
          </div>
          MediBook GP
        </Link>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-foreground mb-2">Apply as a Doctor</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Submit your credentials and documents. An administrator will review your application.
            You can sign in only after approval.
          </p>

          {success ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-4" />
              <p className="text-green-700 font-medium">{success}</p>
              <Link to="/login" className="inline-block mt-4 text-primary font-medium hover:underline">
                Return to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5">Full name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Dr. Jane Smith"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="you@clinic.com.au"
                />
                <p className="text-xs text-muted-foreground mt-1">Used for login and cannot be changed later.</p>
              </div>

              <fieldset>
                <legend className="block text-sm font-medium mb-2">Gender</legend>
                <div className="grid sm:grid-cols-2 gap-3">
                  {(
                    [
                      { value: "male" as const, label: "Male" },
                      { value: "female" as const, label: "Female" },
                    ] as const
                  ).map(({ value, label }) => (
                    <label
                      key={value}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        gender === value
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        required
                        value={value}
                        checked={gender === value}
                        onChange={() => setGender(value)}
                        className="mt-1 text-primary"
                      />
                      <span>
                        <span className="text-sm font-medium text-foreground block">{label}</span>
                        {value === "female" && (
                          <span className="text-xs text-muted-foreground mt-0.5 block">
                            Listed as a Female GP for patients who prefer one. Cannot be changed after you apply.
                          </span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <p className="text-xs text-muted-foreground mt-1">At least 8 characters</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">AHPRA number</label>
                  <input
                    required
                    value={ahpra}
                    onChange={(e) => setAhpra(e.target.value)}
                    className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Specialty</label>
                  <input
                    required
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Cover letter</label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  className="w-full px-3 py-2.5 border border-border rounded-lg text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  placeholder="Brief introduction and experience (optional)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Resume (required)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  required
                  onChange={(e) => setResume(e.target.files?.[0] ?? null)}
                  className="w-full text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-muted file:text-sm file:font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Additional documents
                </label>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setDocuments(e.target.files)}
                  className="w-full text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-muted file:text-sm file:font-medium"
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-60 text-sm"
              >
                {submitting ? "Submitting…" : "Submit application"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
