import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ArrowDownLeft, ArrowUpRight, Landmark, Eye, EyeOff, Wallet as WalletIcon } from "lucide-react";
import { getWallet, topupWallet, withdrawWallet } from "../api/wallet";
import { useNotifications } from "../context/NotificationContext";
import { useToast } from "../context/ToastContext";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import AnimatedNumber from "../components/AnimatedNumber";
import { formatINR, formatDateTime } from "../utils/format";

function Wallet() {
  const { refreshUnread } = useNotifications();
  const { showToast } = useToast();

  const [wallet, setWallet] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await getWallet();
      setWallet(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (fn, label) => {
    setError("");
    const val = parseFloat(amount);
    if (!val || val <= 0) {
      setError("Please enter a valid amount greater than ₹0.");
      return;
    }
    try {
      const data = await fn({ amount: val, note: note.trim() || `${label} (Sandbox)` });
      setWallet(data);
      setAmount("");
      setNote("");
      refreshUnread();
      showToast(`${formatINR(val)} ${label === "Top-up" ? "added to" : "withdrawn from"} wallet`, "success");
    } catch (e) {
      setError(e.message || "Action failed");
      refreshUnread();
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="FinSync Wallet"
        subtitle="Manage your instant sandbox wallet balance & activity"
        right={
          <Link to="/bank-transfer" className="fs-btn fs-btn-secondary fs-btn-sm">
            <Landmark size={15} /> Bank Transfer
          </Link>
        }
      />

      <div className="tr-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="dash-hero-card" style={{ minHeight: 190 }}>
            <div className="dash-hero-top">
              <span className="dash-hero-label">
                <WalletIcon size={16} /> Available Balance
                <span className="fs-badge fs-badge-sandbox" style={{ background: "rgba(255,255,255,0.16)", color: "#FDE68A", borderColor: "rgba(253,230,138,0.4)" }}>
                  Sandbox
                </span>
              </span>
              <button type="button" className="dash-eye-btn" onClick={() => setShowBalance((s) => !s)}>
                {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>
            <div className="dash-hero-balance">
              {loading ? "..." : showBalance ? <AnimatedNumber value={Number(wallet?.balance ?? 0)} /> : "₹ ••••••"}
            </div>
            <div className="dash-hero-sub">
              <span className="dash-hero-pill">Instant P2P &amp; QR payments</span>
            </div>
          </div>

          <div className="fs-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>Add or Withdraw Funds</h2>
            <div className="fs-field">
              <label className="fs-label">Amount (INR)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                className="fs-input"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[500, 1000, 2000, 5000].map((v) => (
                <button key={v} type="button" className="fs-btn fs-btn-ghost fs-btn-sm" onClick={() => setAmount(String(v))}>
                  ₹{v}
                </button>
              ))}
            </div>
            <div className="fs-field">
              <label className="fs-label">Note (Optional)</label>
              <input
                type="text"
                className="fs-input"
                placeholder="e.g. Monthly pocket money"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button type="button" className="fs-btn fs-btn-primary" onClick={() => handleAction(topupWallet, "Top-up")}>
                <Plus size={16} /> Add Money
              </button>
              <button type="button" className="fs-btn fs-btn-secondary" onClick={() => handleAction(withdrawWallet, "Withdrawal")}>
                <ArrowUpRight size={16} /> Withdraw
              </button>
            </div>
          </div>
        </div>

        <div className="fs-card">
          <div className="dash-section-head">
            <h2>Wallet Activity</h2>
            <Link to="/transactions">All History →</Link>
          </div>
          {loading ? (
            <div className="fs-skeleton" style={{ height: 220 }} />
          ) : (wallet?.recentTransactions || []).length === 0 ? (
            <p className="empty-state">No wallet activity yet.</p>
          ) : (
            <ul className="dash-tx-list">
              {wallet.recentTransactions.map((t) => {
                const isCredit = t.type === "CREDIT";
                return (
                  <li key={t.id} className="dash-tx-row" style={{ cursor: "default" }}>
                    <span className={`dash-tx-icon ${isCredit ? "income" : "expense"}`}>
                      {isCredit ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    </span>
                    <div className="dash-tx-info">
                      <span className="dash-tx-title">{t.note}</span>
                      <span className="dash-tx-sub">{formatDateTime(t.createdAt)}</span>
                    </div>
                    <strong className={`dash-tx-amt ${isCredit ? "positive" : "negative"}`}>
                      {isCredit ? "+" : "-"}{formatINR(t.amount)}
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default Wallet;
