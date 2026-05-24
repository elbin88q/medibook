import { Link } from "react-router";
import { CalendarHeart } from "lucide-react";
import { useAuth, dashboardPathForRole } from "../context/AuthContext";

type BrandLogoProps = {
  /** Override home destination (defaults to `/` or role dashboard when logged in) */
  to?: string;
  /** Sidebar on dark accent */
  variant?: "default" | "light" | "onDark";
  className?: string;
};

export default function BrandLogo({ to, variant = "default", className = "" }: BrandLogoProps) {
  const { user } = useAuth();
  const homeTo = to ?? (user ? dashboardPathForRole(user.role) : "/");
  const light = variant === "light" || variant === "onDark";

  return (
    <Link
      to={homeTo}
      className={`flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity ${className}`}
      title="MediBook GP — Home"
    >
      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
        <CalendarHeart className="w-4 h-4 text-white" />
      </div>
      <span className={`font-bold text-xl ${light ? "text-white" : ""}`}>
        <span className={light ? "text-white" : "text-accent"}>MediBook</span>
        <span className={light ? "text-white/90" : "text-primary"}> GP</span>
      </span>
    </Link>
  );
}
