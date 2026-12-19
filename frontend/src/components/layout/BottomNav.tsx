import {
  House,
  Mic,
  ScanLine,
  Store,
  MessageSquareWarning,
} from "lucide-react";
import { NavLink, Link, useLocation } from "react-router-dom";
export function BottomNav({ voice }: { voice: () => void }) {
  const { pathname } = useLocation();
  return (
    <div className="lg:hidden">
      {pathname != "/scan" && (
        <Link className="fab" to="/scan">
          <ScanLine size={18} /> Scan QR
        </Link>
      )}
      <nav className="bottomnav" aria-label="Mobile navigation">
        <NavLink to="/" end>
          <House />
          Home
        </NavLink>
        <NavLink to="/scan">
          <ScanLine />
          Scan
        </NavLink>
        <button onClick={voice}>
          <span>
            <Mic />
          </span>
          Voice
        </button>
        <NavLink to="/business">
          <Store />
          Business
        </NavLink>
        <NavLink to="/disputes">
          <MessageSquareWarning />
          Disputes
        </NavLink>
      </nav>
    </div>
  );
}
