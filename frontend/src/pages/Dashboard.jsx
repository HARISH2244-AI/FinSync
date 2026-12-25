import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import {
  Send,
  QrCode,
  Landmark,
  Users,
  ReceiptText,
  PlusCircle,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingDown,
  Eye,
  EyeOff,
  ChevronRight,
  ScanLine,
  Bell,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { getDashboardSummary } from "../api/transactions";
import { getBankAccounts } from "../api/bankAccounts";
import { topupWallet } from "../api/wallet";
import AppShell from "../components/AppShell";
import AnimatedNumber from "../components/AnimatedNumber";
import AddBankModal from "../components/AddBankModal";
import ReceiveQrModal from "../components/ReceiveQrModal";
import ReceiptModal from "../components/ReceiptModal";
import { useToast } from "../context/ToastContext";
import { formatINR, formatDate } from "../utils/format";
import "./Dashboard.css";

const BAR_COLORS = ["#6C3BF5", "#8B5CF6", "#3B82F6", "#EC4899", "#10B981", "#F59E0B"];

function Dashboard() {
  const { user } = useAuth();
  const { setUnreadCount } = useNotifications();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hideBalance, setHideBalance] = useState(false);

  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupAmt, setTopupAmt] = useState("1000");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const loadData = async () => {
    try {
      const [sum, acctList] = await Promise.all([getDashboardSummary(), getBankAccounts()]);
      setSummary(sum);
      setBanks(acctList);
      setUnreadCount(sum?.unreadNotifications ?? 0);
    } catch (err) {
      setError(err.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTopup = async (e) => {
    e.preventDefault();
    const val = parseFloat(topupAmt);
    if (!val || val <= 0) return;
    try {
      await topupWallet({ amount: val, note: "Quick wallet top-up (Sandbox)" });
      showToast(`${formatINR(val)} added to wallet!`, "success");
      setTopupModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message || "Top-up failed", "error");
    }
  };

  const quickActions = [
    { label: "Send Money", Icon: Send, bg: "linear-gradient(135deg,#7C4DFF,#5B32E6)", onClick: () => navigate("/send-money") },
    { label: "Receive Money", Icon: QrCode, bg: "linear-gradient(135deg,#10B981,#059669)", onClick: () => setQrModalOpen(true) },
    { label: "Bank Transfer", Icon: Landmark, bg: "linear-gradient(135deg,#3B82F6,#1D4ED8)", onClick: () => navigate("/bank-transfer") },
    { label: "Split Bills", Icon: Users, bg: "linear-gradient(135deg,#EC4899,#BE185D)", onClick: () => navigate("/split") },
    { label: "Transactions", Icon: ReceiptText, bg: "linear-gradient(135deg,#F59E0B,#D97706)", onClick: () => navigate("/transactions") },
    { label: "Add Bank", Icon: PlusCircle, bg: "linear-gradient(135deg,#0F172A,#334155)", onClick: () => setBankModalOpen(true) },
  ];

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <AppShell>
      <div className="dash-wrap">
        <div className="dash-welcome">
          <div>
            <h1>
              {greeting()}, {user?.name?.split(" ")[0] || "there"} 👋
            </h1>
            <p>Here is your FinSync overview &mdash; wallet, transfers, splits &amp; spending insights.</p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <Link to="/notifications" className="fs-btn fs-btn-ghost fs-btn-sm">
              <Bell size={15} />
              {summary?.unreadNotifications > 0 ? `${summary.unreadNotifications} Unread` : "Alerts"}
            </Link>
            <Link to="/scan-pay" className="fs-btn fs-btn-primary fs-btn-sm">
              <ScanLine size={15} /> Scan &amp; Pay
            </Link>
          </div>
        </div>

        {error && <p className="auth-error">{error}</p>}

        {/* Hero Card + Quick Actions */}
        <div className="dash-top-grid">
          <div className="dash-hero-card">
            <div className="dash-hero-top">
              <span className="dash-hero-label">
                <Wallet size={16} /> Available Wallet Balance
                <span className="fs-badge fs-badge-sandbox" style={{ background: "rgba(255,255,255,0.16)", color: "#FDE68A", borderColor: "rgba(253,230,138,0.4)" }}>
                  Sandbox
                </span>
              </span>
              <button
                type="button"
                className="dash-eye-btn"
                onClick={() => setHideBalance((h) => !h)}
                aria-label="Toggle balance visibility"
              >
                {hideBalance ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="dash-hero-balance">
              {loading ? (
                <div className="fs-skeleton" style={{ width: 220, height: 42, opacity: 0.25 }} />
              ) : hideBalance ? (
                "₹ ••••••"
              ) : (
                <AnimatedNumber value={Number(summary?.walletBalance ?? 0)} />
              )}
            </div>

            <div className="dash-hero-sub">
              <span className="dash-hero-pill">
                <Landmark size={13} /> Linked Banks: {hideBalance ? "••••" : formatINR(summary?.totalBankBalance ?? 0)}
              </span>
              {user?.upiId && (
                <span className="dash-hero-pill">UPI: {user.upiId}</span>
              )}
            </div>

            <div className="dash-hero-actions">
              <button type="button" className="dash-hero-btn" onClick={() => setTopupModalOpen(true)} data-cursor-hover>
                <PlusCircle size={15} /> Add Money
              </button>
              <button type="button" className="dash-hero-btn secondary" onClick={() => navigate("/bank-transfer")} data-cursor-hover>
                <Send size={15} /> A-to-B Transfer
              </button>
            </div>
          </div>

          <div className="fs-card dash-quick-card">
            <h2>Quick Actions</h2>
            <div className="dash-quick-grid">
              {quickActions.map(({ label, Icon, bg, onClick }) => (
                <button key={label} type="button" className="dash-qa-btn" onClick={onClick} data-cursor-hover>
                  <span className="dash-qa-icon" style={{ background: bg }}>
                    <Icon size={20} />
                  </span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="dash-kpi-grid">
          <div className="fs-card fs-card-hover dash-kpi-card">
            <div className="dash-kpi-icon" style={{ background: "var(--color-primary-light)", color: "var(--color-primary)" }}>
              <Wallet size={22} />
            </div>
            <div className="dash-kpi-meta">
              <span>Wallet Balance</span>
              <strong>{hideBalance ? "••••" : formatINR(summary?.walletBalance ?? 0)}</strong>
            </div>
          </div>

          <div className="fs-card fs-card-hover dash-kpi-card">
            <div className="dash-kpi-icon" style={{ background: "var(--color-danger-bg)", color: "var(--color-danger)" }}>
              <ArrowUpRight size={22} />
            </div>
            <div className="dash-kpi-meta">
              <span>Total Money Sent</span>
              <strong>{hideBalance ? "••••" : formatINR(summary?.totalSent ?? 0)}</strong>
            </div>
          </div>

          <div className="fs-card fs-card-hover dash-kpi-card">
            <div className="dash-kpi-icon" style={{ background: "var(--color-success-bg)", color: "var(--color-success)" }}>
              <ArrowDownLeft size={22} />
            </div>
            <div className="dash-kpi-meta">
              <span>Total Money Received</span>
              <strong>{hideBalance ? "••••" : formatINR(summary?.totalReceived ?? 0)}</strong>
            </div>
          </div>

          <div className="fs-card fs-card-hover dash-kpi-card">
            <div className="dash-kpi-icon" style={{ background: "var(--color-warning-bg)", color: "var(--color-warning)" }}>
              <TrendingDown size={22} />
            </div>
            <div className="dash-kpi-meta">
              <span>Monthly Spending</span>
              <strong>{hideBalance ? "••••" : formatINR(summary?.monthlySpending ?? 0)}</strong>
            </div>
          </div>
        </div>

        {/* Interactive Charts Row */}
        <div className="dash-charts-grid">
          <div className="fs-card">
            <div className="dash-section-head">
              <h2>Transaction Overview (6 Months)</h2>
              <Link to="/analytics">Analytics <ChevronRight size={14} /></Link>
            </div>
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={summary?.monthlyTrend || []}>
                  <defs>
                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6C3BF5" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#6C3BF5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="month" stroke="var(--color-text-muted)" fontSize={12} />
                  <YAxis stroke="var(--color-text-muted)" fontSize={12} />
                  <Tooltip
                    formatter={(value) => formatINR(value)}
                    contentStyle={{
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                      color: "var(--color-text)",
                    }}
                  />
                  <Area type="monotone" dataKey="income" name="Received / Income" stroke="#16A34A" strokeWidth={2.5} fill="url(#incGrad)" />
                  <Area type="monotone" dataKey="expense" name="Sent / Expense" stroke="#6C3BF5" strokeWidth={2.5} fill="url(#expGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="fs-card">
            <div className="dash-section-head">
              <h2>Monthly Expenses</h2>
              <Link to="/budget">Budgets <ChevronRight size={14} /></Link>
            </div>
            {(summary?.categoryBreakdown || []).length === 0 ? (
              <p className="empty-state" style={{ paddingTop: 70 }}>
                No expenses recorded this month yet.
              </p>
            ) : (
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={summary.categoryBreakdown} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
                    <XAxis type="number" stroke="var(--color-text-muted)" fontSize={11} />
                    <YAxis type="category" dataKey="category" stroke="var(--color-text-muted)" fontSize={12} width={86} />
                    <Tooltip
                      formatter={(value) => formatINR(value)}
                      contentStyle={{
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                        color: "var(--color-text)",
                      }}
                    />
                    <Bar dataKey="amount" name="Spent" radius={[0, 8, 8, 0]}>
                      {summary.categoryBreakdown.map((entry, idx) => (
                        <Cell key={entry.category} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions + Bank & Splits */}
        <div className="dash-bottom-grid">
          <div className="fs-card">
            <div className="dash-section-head">
              <h2>Recent Transactions</h2>
              <Link to="/transactions">View All <ChevronRight size={14} /></Link>
            </div>
            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[1, 2, 3].map((i) => <div key={i} className="fs-skeleton" style={{ height: 58 }} />)}
              </div>
            ) : (summary?.recentTransactions || []).length === 0 ? (
              <p className="empty-state">No transactions yet. Try sending a sandbox transfer or adding a transaction.</p>
            ) : (
              <ul className="dash-tx-list">
                {summary.recentTransactions.map((t) => {
                  const isFailed = t.status === "FAILED";
                  const isIncome = t.type === "INCOME";
                  return (
                    <li
                      key={t.id}
                      className="dash-tx-row"
                      onClick={() =>
                        setSelectedReceipt({
                          referenceId: t.referenceId,
                          amount: t.amount,
                          status: t.status || "SUCCESS",
                          date: t.createdAt || t.date,
                          counterparty: t.counterparty || t.category,
                          paymentMethod: t.paymentMethod,
                          category: t.category,
                          description: t.description,
                          sandbox: true,
                        })
                      }
                    >
                      <span className={`dash-tx-icon ${isFailed ? "failed" : isIncome ? "income" : "expense"}`}>
                        {isIncome ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </span>
                      <div className="dash-tx-info">
                        <span className="dash-tx-title">
                          {t.counterparty ? `${t.counterparty} · ${t.category}` : t.category}
                        </span>
                        <span className="dash-tx-sub">
                          {t.description || formatDate(t.date)} &bull; {t.referenceId}
                        </span>
                      </div>
                      <div className={`dash-tx-amt ${isFailed ? "" : isIncome ? "positive" : "negative"}`}>
                        <div>{isFailed ? "" : isIncome ? "+" : "-"}{formatINR(t.amount)}</div>
                        <span className={`fs-badge ${isFailed ? "fs-badge-danger" : "fs-badge-success"}`} style={{ fontSize: 10, padding: "2px 7px" }}>
                          {t.status || "SUCCESS"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="fs-card">
              <div className="dash-section-head">
                <h2>Linked Bank Accounts</h2>
                <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={() => setBankModalOpen(true)}>
                  + Add
                </button>
              </div>
              {banks.length === 0 ? (
                <div style={{ textAlign: "center", padding: "14px 8px" }}>
                  <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--color-text-muted)" }}>
                    No sandbox bank account linked yet. Link one to try A-to-B transfers!
                  </p>
                  <button type="button" className="fs-btn fs-btn-primary fs-btn-sm" onClick={() => setBankModalOpen(true)}>
                    <Landmark size={15} /> Link Sandbox Bank
                  </button>
                </div>
              ) : (
                <div className="dash-bank-mini">
                  <div className="dash-bank-mini-top">
                    <div>
                      <div style={{ fontSize: 12, opacity: 0.75 }}>{banks[0].isPrimary ? "Primary Account" : "Bank Account"}</div>
                      <strong style={{ fontSize: 16 }}>{banks[0].bankName}</strong>
                    </div>
                    <span className="fs-badge" style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}>
                      {banks[0].maskedNumber}
                    </span>
                  </div>
                  <div className="dash-bank-mini-bal">
                    {hideBalance ? "₹ ••••••" : formatINR(banks[0].balance)}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, opacity: 0.85 }}>
                    <span>{banks.length} linked account{banks.length > 1 ? "s" : ""}</span>
                    <Link to="/profile" style={{ color: "#C4B5FD", fontWeight: 600 }}>Manage →</Link>
                  </div>
                </div>
              )}
            </div>

            <div className="fs-card fs-card-hover" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
              <div>
                <p style={{ margin: 0, fontSize: 12.5, color: "var(--color-text-muted)", fontWeight: 600 }}>
                  Pending Split Bills
                </p>
                <p style={{ margin: "4px 0 0", fontSize: 24, fontWeight: 800, fontFamily: "var(--font-display)", color: "var(--color-warning)" }}>
                  {formatINR(summary?.pendingSplitsTotal ?? 0)}
                </p>
              </div>
              <Link to="/split" className="fs-btn fs-btn-secondary fs-btn-sm">
                <Users size={15} /> Open Splits
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Add Wallet Money Modal */}
      {topupModalOpen && (
        <div className="fs-modal-backdrop" onClick={() => setTopupModalOpen(false)}>
          <div className="fs-modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>Add Money to Wallet</h3>
              <span className="fs-badge fs-badge-sandbox">Sandbox</span>
            </div>
            <form onSubmit={handleTopup} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="fs-field">
                <label className="fs-label">Amount (INR)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  className="fs-input"
                  value={topupAmt}
                  onChange={(e) => setTopupAmt(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[500, 1000, 2000, 5000].map((v) => (
                  <button key={v} type="button" className="fs-btn fs-btn-ghost fs-btn-sm" onClick={() => setTopupAmt(String(v))}>
                    +₹{v}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => setTopupModalOpen(false)}>Cancel</button>
                <button type="submit" className="fs-btn fs-btn-primary">Add Sandbox Funds</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AddBankModal
        open={bankModalOpen}
        onClose={() => setBankModalOpen(false)}
        onAdded={loadData}
        defaultHolderName={user?.name || ""}
      />
      <ReceiveQrModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />
      <ReceiptModal open={Boolean(selectedReceipt)} onClose={() => setSelectedReceipt(null)} item={selectedReceipt} />
    </AppShell>
  );
}

export default Dashboard;
