import { useEffect, useState } from "react";
import { Landmark, Copy, Plus, Star, Trash2, Save, Wallet } from "lucide-react";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import AddBankModal from "../components/AddBankModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { updateProfile, updatePreferences } from "../api/profile";
import {
  getBankAccounts,
  setPrimaryBankAccount,
  addSandboxBankFunds,
  deleteBankAccount,
} from "../api/bankAccounts";
import { formatINR, getInitials } from "../utils/format";

const AVATAR_COLORS = ["#6C3BF5", "#0F172A", "#0EA5E9", "#10B981", "#EC4899", "#F59E0B"];

function Profile() {
  const { user, setUserProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || "",
    mobileNumber: user?.mobileNumber || "",
    upiId: user?.upiId || "",
    avatarColor: user?.avatarColor || "#6C3BF5",
  });
  const [defaultMode, setDefaultMode] = useState(user?.defaultPaymentMode || "BANK");
  const [banks, setBanks] = useState([]);
  const [saving, setSaving] = useState(false);
  const [addBankOpen, setAddBankOpen] = useState(false);

  const loadBanks = () => getBankAccounts().then(setBanks).catch(() => {});

  useEffect(() => {
    loadBanks();
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        mobileNumber: user.mobileNumber || "",
        upiId: user.upiId || "",
        avatarColor: user.avatarColor || "#6C3BF5",
      });
      setDefaultMode(user.defaultPaymentMode || "BANK");
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProfile(form);
      setUserProfile(updated);
      showToast("Profile updated successfully!", "success");
    } catch (err) {
      showToast(err.message || "Failed to update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePrefSave = async (nextMode) => {
    setDefaultMode(nextMode);
    try {
      const updated = await updatePreferences({ defaultPaymentMode: nextMode });
      setUserProfile(updated);
      showToast("Default payment preference saved", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleFund = async (id) => {
    try {
      await addSandboxBankFunds(id, 5000);
      showToast("₹5,000 sandbox funds added!", "success");
      loadBanks();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <AppShell>
      <PageHeader title="Profile & Linked Banks" subtitle="Manage your FinSync identity, UPI handle & sandbox accounts" />

      <div className="tr-grid">
        {/* Profile Card */}
        <div className="fs-card">
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 22 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                background: form.avatarColor,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                fontWeight: 800,
                boxShadow: "0 10px 24px rgba(108,59,245,0.28)",
              }}
            >
              {getInitials(form.name || user?.name)}
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 21 }}>{user?.name}</h2>
              <p style={{ margin: "2px 0 6px", fontSize: 13.5, color: "var(--color-text-muted)" }}>{user?.email}</p>
              {user?.upiId && (
                <button
                  type="button"
                  className="fs-badge fs-badge-primary"
                  style={{ border: "none", cursor: "pointer" }}
                  onClick={() => {
                    navigator.clipboard?.writeText(user.upiId);
                    showToast("UPI ID copied!", "success");
                  }}
                >
                  {user.upiId} <Copy size={12} />
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="fs-field">
              <label className="fs-label">Full Name</label>
              <input className="fs-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="fs-field">
              <label className="fs-label">Mobile Number</label>
              <input
                className="fs-input"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, "").slice(0, 10) })}
              />
            </div>
            <div className="fs-field">
              <label className="fs-label">FinSync UPI ID</label>
              <input className="fs-input" placeholder="username@finsync" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} />
            </div>
            <div className="fs-field">
              <label className="fs-label">Avatar Accent</label>
              <div style={{ display: "flex", gap: 10 }}>
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, avatarColor: c })}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      background: c,
                      border: form.avatarColor === c ? "3px solid var(--color-text)" : "2px solid transparent",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </div>
            <button type="submit" className="fs-btn fs-btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : "Save Profile Changes"}
            </button>
          </form>

          <hr style={{ border: "none", borderTop: "1px solid var(--color-border)", margin: "22px 0" }} />

          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Default Payment Preference</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button
              type="button"
              className={`tr-source-option ${defaultMode === "BANK" ? "selected" : ""}`}
              onClick={() => handlePrefSave("BANK")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13.5, color: "var(--color-text)" }}>
                <Landmark size={17} /> Primary Bank
              </span>
            </button>
            <button
              type="button"
              className={`tr-source-option ${defaultMode === "WALLET" ? "selected" : ""}`}
              onClick={() => handlePrefSave("WALLET")}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13.5, color: "var(--color-text)" }}>
                <Wallet size={17} /> FinSync Wallet
              </span>
            </button>
          </div>
        </div>

        {/* Linked Bank Accounts */}
        <div className="fs-card">
          <div className="dash-section-head">
            <h2>Linked Bank Accounts</h2>
            <button type="button" className="fs-btn fs-btn-primary fs-btn-sm" onClick={() => setAddBankOpen(true)}>
              <Plus size={15} /> Add Bank
            </button>
          </div>

          {banks.length === 0 ? (
            <p className="empty-state">No bank accounts linked yet. Add a sandbox account to enable A-to-B transfers.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {banks.map((b) => (
                <div
                  key={b.id}
                  style={{
                    borderRadius: 18,
                    padding: 18,
                    color: "#fff",
                    background: `linear-gradient(135deg, ${b.accentColor || "#4B21B8"} 0%, #0F172A 100%)`,
                    boxShadow: "0 10px 26px rgba(15,23,42,0.2)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <strong style={{ fontSize: 16 }}>{b.bankName}</strong>
                      <div style={{ fontSize: 12, opacity: 0.78 }}>{b.accountHolderName} &bull; {b.accountType}</div>
                    </div>
                    {b.isPrimary && (
                      <span className="fs-badge" style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}>
                        <Star size={11} /> Primary
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, fontFamily: "var(--font-display)" }}>
                    {formatINR(b.balance)}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, opacity: 0.85 }}>
                    <span>{b.maskedNumber}</span>
                    <span>{b.ifscCode}</span>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 4 }}>
                    <button
                      type="button"
                      className="fs-btn fs-btn-sm"
                      style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}
                      onClick={() => handleFund(b.id)}
                    >
                      +₹5,000 Demo Funds
                    </button>
                    {!b.isPrimary && (
                      <button
                        type="button"
                        className="fs-btn fs-btn-sm"
                        style={{ background: "rgba(255,255,255,0.12)", color: "#fff" }}
                        onClick={() => setPrimaryBankAccount(b.id).then(() => { showToast("Primary account updated", "success"); loadBanks(); })}
                      >
                        Set Primary
                      </button>
                    )}
                    <button
                      type="button"
                      className="fs-btn fs-btn-sm"
                      style={{ background: "rgba(239,68,68,0.26)", color: "#FECACA", marginLeft: "auto" }}
                      onClick={() => deleteBankAccount(b.id).then(() => { showToast("Bank account removed", "info"); loadBanks(); })}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AddBankModal open={addBankOpen} onClose={() => setAddBankOpen(false)} onAdded={loadBanks} defaultHolderName={user?.name || ""} />
    </AppShell>
  );
}

export default Profile;
