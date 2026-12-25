import { useState } from "react";
import { X } from "lucide-react";
import { createBankAccount } from "../api/bankAccounts";
import { useToast } from "../context/ToastContext";

const POPULAR_BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Canara Bank",
  "FinSync Sandbox Bank",
];

function AddBankModal({ open, onClose, onAdded, defaultHolderName = "" }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    bankName: "HDFC Bank",
    accountHolderName: defaultHolderName,
    accountNumber: "",
    ifscCode: "HDFC0001234",
    accountType: "SAVINGS",
    openingBalance: "25000",
    setPrimary: true,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const acct = form.accountNumber.replace(/\s+/g, "");
    if (!/^\d{6,18}$/.test(acct)) {
      setError("Account number must contain 6 to 18 digits.");
      return;
    }
    if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(form.ifscCode.trim())) {
      setError("IFSC must be 11 characters (e.g. HDFC0001234).");
      return;
    }

    setSubmitting(true);
    try {
      const saved = await createBankAccount({
        ...form,
        accountNumber: acct,
        ifscCode: form.ifscCode.trim().toUpperCase(),
        openingBalance: parseFloat(form.openingBalance || "0"),
      });
      showToast(`${saved.bankName} ${saved.maskedNumber} linked (Sandbox)`, "success");
      setForm({
        bankName: "HDFC Bank",
        accountHolderName: defaultHolderName,
        accountNumber: "",
        ifscCode: "HDFC0001234",
        accountType: "SAVINGS",
        openingBalance: "25000",
        setPrimary: false,
      });
      onAdded?.(saved);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to link bank account");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fs-modal-backdrop" onClick={onClose}>
      <div className="fs-modal" onClick={(e) => e.stopPropagation()}>
        <div className="fs-modal-header">
          <div>
            <h3>Link Bank Account</h3>
            <span className="fs-badge fs-badge-sandbox" style={{ marginTop: 4 }}>
              Sandbox Demo Account
            </span>
          </div>
          <button type="button" className="fs-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="fs-field">
            <label className="fs-label">Bank Name</label>
            <select
              className="fs-select"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            >
              {POPULAR_BANKS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div className="fs-field">
            <label className="fs-label">Account Holder Name</label>
            <input
              className="fs-input"
              required
              placeholder="e.g. Aarav Sharma"
              value={form.accountHolderName}
              onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="fs-field">
              <label className="fs-label">Account Number (Demo)</label>
              <input
                className="fs-input"
                required
                placeholder="123456789012"
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              />
            </div>
            <div className="fs-field">
              <label className="fs-label">IFSC Code</label>
              <input
                className="fs-input"
                required
                placeholder="HDFC0001234"
                value={form.ifscCode}
                onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="fs-field">
              <label className="fs-label">Account Type</label>
              <select
                className="fs-select"
                value={form.accountType}
                onChange={(e) => setForm({ ...form, accountType: e.target.value })}
              >
                <option value="SAVINGS">Savings</option>
                <option value="CURRENT">Current</option>
              </select>
            </div>
            <div className="fs-field">
              <label className="fs-label">Opening Sandbox Balance (₹)</label>
              <input
                className="fs-input"
                type="number"
                min="0"
                step="0.01"
                value={form.openingBalance}
                onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
              />
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.setPrimary}
              onChange={(e) => setForm({ ...form, setPrimary: e.target.checked })}
            />
            Set as primary payment account
          </label>

          {error && <p className="auth-error">{error}</p>}

          <div className="fs-alert fs-alert-sandbox" style={{ fontSize: 12 }}>
            Do not enter real banking credentials. This links a simulated sandbox account stored in your FinSync database for demo transfers.
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" className="fs-btn fs-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="fs-btn fs-btn-primary" disabled={submitting}>
              {submitting ? "Linking..." : "Link Sandbox Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddBankModal;
