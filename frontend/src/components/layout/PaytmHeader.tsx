import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import type { Profile } from "../../lib/supabase";
const links = [
  ["/", "Home"],
  ["/scan", "Scan"],
  ["/business", "Business"],
  ["/business/analyst", "Analyst"],
  ["/disputes", "Disputes"],
] as const;
export function Brand() {
  return (
    <span aria-label="Paytm Rakshak AI" className="brand">
      pay<span>tm</span>
      <b>Rakshak AI</b>
    </span>
  );
}
export function PaytmHeader({
  profile,
  exit,
}: {
  profile: Profile | null;
  exit: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-white shadow-sm">
      <div className="mx-auto flex min-h-17 max-w-7xl items-center justify-between gap-2 px-4 lg:px-6">
        <Link to="/" className="flex min-h-11 items-center">
          <Brand />
        </Link>
        {profile && (
          <nav className="hidden items-center gap-5 lg:flex">
            {links.map(([path, label]) => (
              <NavLink end key={path} to={path}>
                {label}
              </NavLink>
            ))}
          </nav>
        )}
        {profile ? (
          <div className="flex items-center gap-1 lg:gap-3">
            <NavLink className="icon" to="/privacy" aria-label="Privacy">
              <ShieldCheck />
            </NavLink>
            <span className="avatar">
              <UserRound size={17} />
            </span>
            <span className="phone">{profile.masked}</span>
            <button className="icon" onClick={exit} aria-label="Logout">
              <LogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <Link to="/auth" className="text-sm font-bold">
            Sign In / Register
          </Link>
        )}
      </div>
    </header>
  );
}
