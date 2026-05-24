import { CalendarHeart, Shield, Users, Stethoscope } from "lucide-react";
import { Link } from "react-router";

export default function About() {
  return (
    <div className="bg-background">
      <section className="bg-accent text-white py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">About MediBook GP</h1>
          <p className="text-white/80 text-lg leading-relaxed">
            We connect patients across Australia with AHPRA-verified general practitioners
            for in-person, telehealth, and phone consultations — with bulk billing where available.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { icon: Stethoscope, title: "Verified GPs", desc: "Every doctor is AHPRA-registered and reviewed before joining the platform." },
          { icon: Users, title: "Patient-first", desc: "Book, manage records, message your doctor, and pay invoices in one place." },
          { icon: Shield, title: "Private & secure", desc: "Medical records are visible only to you, your treating doctor, and authorised admin staff." },
          { icon: CalendarHeart, title: "Easy booking", desc: "Real-time availability, instant confirmation, and automated appointment messages." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <Icon className="w-8 h-8 text-primary mb-3" />
            <h3 className="font-semibold text-foreground mb-2">{title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-20 space-y-6 text-muted-foreground leading-relaxed">
        <h2 className="text-xl font-bold text-foreground">Our mission</h2>
        <p>
          MediBook GP reduces wait times and administrative friction for patients and practices.
          New patients register online and are approved by our team before their first login.
          Doctors apply with credentials and documents; once approved, they receive login access
          and can manage schedules, records, prescriptions, and secure messaging.
        </p>
        <h2 className="text-xl font-bold text-foreground">For doctors</h2>
        <p>
          Interested in joining?{" "}
          <Link to="/apply-doctor" className="text-primary font-medium hover:underline">
            Apply as a doctor
          </Link>{" "}
          with your resume and supporting documents. Our administrators review each application
          before accounts are activated.
        </p>
        <h2 className="text-xl font-bold text-foreground">Contact</h2>
        <p>
          Questions or support: message us after signing in — every patient receives a welcome
          message from MediBook support. Email enquiries: support@medibook.com.au
        </p>
      </section>
    </div>
  );
}
