import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sun, Moon, Lock, Bell, LogOut, ShieldCheck } from "lucide-react";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { changePassword, updatePreferences } from "../api/profile";

function Settings() {
  const { user, logout, setUserProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const [prefs, setPrefs] = useState({
    notifyPayments: user?.notifyPayments ?? true,
    notifySplits: user?.notifySplits ?? true,
    notifyAccount: user?.notifyAccount ?? true,
  });

  const handleTogglePref = async (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      const updated = await updatePreferences(next);
      setUserProfile(updated);
      showToast("Notification preference updated", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    if (pwForm.newPassword.length < 6) {
      setPwError("New password must be at least 6 characters.");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }
    setPwSaving(true);
    try {
      await changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast("Password changed successfully!", "success");
    } catch (err) {
      setPwError(err.message || "Failed to change password.");
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <AppShell>
      <PageHeader title="Settings" subtitle="Appearance, security & notification preferences" />

      <div className="tr-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Appearance */}
          <div className="fs-card">
            <h2 style={{ margin: "0 0 14px", fontSize: 17, display: "flex", alignItems: "center", gap: 8 }}>
              {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />} Appearance
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <button
                type="button"
                className={`tr-source-option ${theme === "light" ? "selected" : ""}`}
                onClick={() => setTheme("light", true)}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, color: "var(--color-text)" }}>
                  <Sun size={18} /> Light Mode
                </span>
              </button>
              <button
                type="button"
                className={`tr-source-option ${theme === "dark" ? "selected" : ""}`}
                onClick={() => setTheme("dark", true)}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, color: "var(--color-text)" }}>
                  <Moon size={18} /> Dark Mode
                </span>
              </button>
            </div>
          </div>

          {/* Notification Toggles */}
          <div className="fs-card">
            <h2 style={{ margin: "0 0 14px", fontSize: 17, display: "flex", alignItems: "center", gap: 8 }}>
              <Bell size={18} /> Notification Preferences
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { key: "notifyPayments", label: "Payment & Transfer Alerts", desc: "Success, failure & incoming transfer alerts" },
                { key: "notifySplits", label: "Split Bill Alerts", desc: "New bills, settlements & payment reminders" },
                { key: "notifyAccount", label: "Account & Security Alerts", desc: "Profile updates, bank linking & password changes" },
              ].map((item) => (
                <label
                  key={item.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "12px 14px",
                    borderRadius: 14,
                    background: "var(--color-surface-subtle)",
                    border: "1px solid var(--color-border)",
                    cursor: "pointer",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 14, display: "block" }}>{item.label}</strong>
                    <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{item.desc}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[item.key])}
                    onChange={() => handleTogglePref(item.key)}
                    style={{ width: 18, height: 18, accentColor: "var(--color-primary)" }}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Security / Change Password + Logout */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="fs-card">
            <h2 style={{ margin: "0 0 14px", fontSize: 17, display: "flex", alignItems: "center", gap: 8 }}>
              <Lock size={18} /> Change Password
            </h2>
            <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="fs-field">
                <label className="fs-label">Current Password</label>
                <input
                  type="password"
                  className="fs-input"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                />
              </div>
              <div className="fs-field">
                <label className="fs-label">New Password</label>
                <input
                  type="password"
                  className="fs-input"
                  required
                  minLength={6}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                />
              </div>
              <div className="fs-field">
                <label className="fs-label">Confirm New Password</label>
                <input
                  type="password"
                  className="fs-input"
                  required
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                />
              </div>
              {pwError && <p className="auth-error">{pwError}</p>}
              <button type="submit" className="fs-btn fs-btn-primary" disabled={pwSaving}>
                {pwSaving ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>

          <div className="fs-card">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <ShieldCheck size={18} color="var(--color-primary)" />
              <strong>FinSync Sandbox Security</strong>
            </div>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--color-text-muted)", lineHeight: 1.5 }}>
              Signed in as <strong>{user?.email}</strong>. Sessions are protected with JWT and passwords are encrypted using BCrypt. This demo environment does not connect to live banking networks.
            </p>
            <button
              type="button"
              className="fs-btn fs-btn-danger"
              style={{ width: "100%" }}
              onClick={() => { logout(); navigate("/login"); }}
            >
              <LogOut size={16} /> Log Out of FinSync
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default Settings;
