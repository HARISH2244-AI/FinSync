import { NavLink } from "react-router-dom";
import { LayoutDashboard, Send, Users, ReceiptText, User } from "lucide-react";
import "./BottomNav.css";

const items = [
  { to: "/dashboard", label: "Home", Icon: LayoutDashboard },
  { to: "/send-money", label: "Send", Icon: Send },
  { to: "/split", label: "Split", Icon: Users },
  { to: "/transactions", label: "History", Icon: ReceiptText },
  { to: "/profile", label: "Profile", Icon: User },
];

function BottomNav() {
  return (
    <nav className="fs-bottom-nav no-print">
      {items.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          data-cursor-hover
          className={({ isActive }) => `fs-bnav-item ${isActive ? "active" : ""}`}
        >
          <span className="fs-bnav-icon">
            <Icon size={20} />
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default BottomNav;
