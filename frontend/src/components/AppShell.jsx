import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Send,
  Landmark,
  Users,
  ReceiptText,
  Bell,
  Wallet,
  PieChart,
  BarChart3,
  FileText,
  Globe,
  ScanLine,
  User,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Search,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useNotifications } from "../context/NotificationContext";
import FinSyncLogo from "./FinSyncLogo";
import BottomNav from "./BottomNav";
import { getInitials } from "../utils/format";
import "./AppShell.css";

const primaryNav = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/send-money", label: "Send Money", Icon: Send },
  { to: "/bank-transfer", label: "Bank Transfer", Icon: Landmark },
  { to: "/split", label: "Split Bills", Icon: Users },
  { to: "/transactions", label: "Transactions", Icon: ReceiptText },
  { to: "/notifications", label: "Notifications", Icon: Bell, showBadge: true },
];

const financeNav = [
  { to: "/wallet", label: "Wallet", Icon: Wallet },
  { to: "/scan-pay", label: "Scan & Pay", Icon: ScanLine },
  { to: "/budget", label: "Budget & Goals", Icon: PieChart },
  { to: "/analytics", label: "Analytics", Icon: BarChart3 },
  { to: "/reports", label: "Reports", Icon: FileText },
  { to: "/currency", label: "Currency", Icon: Globe },
];

const accountNav = [
  { to: "/profile", label: "Profile", Icon: User },
  { to: "/settings", label: "Settings", Icon: Settings },
];

function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/transactions?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery("");
  };

  const renderLinks = (items) =>
    items.map(({ to, label, Icon, showBadge }) => (
      <NavLink
        key={to}
        to={to}
        onClick={() => setDrawerOpen(false)}
        data-cursor-hover
        className={({ isActive }) => `fs-nav-link ${isActive ? "active" : ""}`}
      >
        <Icon size={18} strokeWidth={2} />
        <span>{label}</span>
        {showBadge && unreadCount > 0 && (
          <span className="fs-nav-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </NavLink>
    ));

  return (
    <div className="fs-shell">
      {/* Desktop / Drawer Sidebar */}
      {drawerOpen && (
        <div className="fs-drawer-overlay" onClick={() => setDrawerOpen(false)} />
      )}
      <aside className={`fs-sidebar no-print ${drawerOpen ? "open" : ""}`}>
        <div className="fs-sidebar-brand">
          <NavLink to="/dashboard" onClick={() => setDrawerOpen(false)}>
            <FinSyncLogo size={36} light />
          </NavLink>
          <button
            type="button"
            className="fs-drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="fs-sidebar-scroll">
          <p className="fs-nav-group-label">Payments</p>
          <nav className="fs-nav-list">{renderLinks(primaryNav)}</nav>

          <p className="fs-nav-group-label">Tools & Finance</p>
          <nav className="fs-nav-list">{renderLinks(financeNav)}</nav>

          <p className="fs-nav-group-label">Account</p>
          <nav className="fs-nav-list">{renderLinks(accountNav)}</nav>
        </div>

        <div className="fs-sidebar-footer">
          <div className="fs-sandbox-chip">
            <span className="fs-sandbox-dot" />
            Sandbox Demo Mode
          </div>
          <button type="button" className="fs-logout-btn" onClick={handleLogout} data-cursor-hover>
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="fs-content-wrap">
        <header className="fs-topbar no-print">
          <div className="fs-topbar-left">
            <button
              type="button"
              className="fs-icon-btn fs-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="fs-mobile-logo">
              <FinSyncLogo size={30} />
            </div>
            <form className="fs-topbar-search" onSubmit={handleSearchSubmit}>
              <Search size={16} />
              <input
                type="text"
                placeholder="Search transactions, IDs, or names..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
          </div>

          <div className="fs-topbar-right">
            <span className="fs-badge fs-badge-sandbox fs-hide-sm">Sandbox</span>

            <button
              type="button"
              className="fs-icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              data-cursor-hover
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <NavLink
              to="/notifications"
              className="fs-icon-btn"
              title="Notifications"
              data-cursor-hover
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="fs-topbar-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
              )}
            </NavLink>

            <div className="fs-profile-wrap">
              <button
                type="button"
                className="fs-profile-btn"
                onClick={() => setProfileMenuOpen((o) => !o)}
                data-cursor-hover
              >
                <span
                  className="fs-avatar-sm"
                  style={{ background: user?.avatarColor || "var(--color-primary)" }}
                >
                  {getInitials(user?.name)}
                </span>
                <span className="fs-profile-name fs-hide-sm">
                  {user?.name?.split(" ")[0] || "Account"}
                </span>
              </button>

              {profileMenuOpen && (
                <div
                  className="fs-profile-dropdown"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <div className="fs-profile-dd-head">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <NavLink to="/profile" onClick={() => setProfileMenuOpen(false)}>
                    <User size={15} /> Profile & Banks
                  </NavLink>
                  <NavLink to="/settings" onClick={() => setProfileMenuOpen(false)}>
                    <Settings size={15} /> Settings
                  </NavLink>
                  <button type="button" onClick={handleLogout} className="danger">
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="fs-main page-enter">{children}</main>
      </div>

      <BottomNav />
    </div>
  );
}

export default AppShell;
