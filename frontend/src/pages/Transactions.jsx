import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Search,
  Plus,
  Download,
  BarChart3,
  FileText,
  ArrowUpRight,
  ArrowDownLeft,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import ReceiptModal from "../components/ReceiptModal";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "../api/transactions";
import { useToast } from "../context/ToastContext";
import { formatINR, formatDate } from "../utils/format";
import { downloadReceiptPdf } from "../utils/receipt";
import "./Transactions.css";

const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Salary",
  "Transfer",
  "Bank Transfer",
  "Split Payment",
  "Wallet Top-up",
  "Other",
];

const QUICK_TABS = [
  { id: "ALL", label: "All" },
  { id: "SENT", label: "Money Sent" },
  { id: "RECEIVED", label: "Money Received" },
  { id: "BANK_TRANSFER", label: "Bank Transfers" },
  { id: "SPLIT", label: "Split Payments" },
];

function emptyForm() {
  return {
    amount: "",
    type: "EXPENSE",
    category: "Food",
    description: "",
    date: new Date().toISOString().slice(0, 10),
  };
}

function Transactions() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [quickTab, setQuickTab] = useState("ALL");
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const load = async () => {
    try {
      const data = await getTransactions();
      setTransactions(data);
    } catch (err) {
      setError(err.message || "Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return transactions
      .filter((t) => {
        if (quickTab === "SENT") return t.type === "EXPENSE";
        if (quickTab === "RECEIVED") return t.type === "INCOME";
        if (quickTab === "BANK_TRANSFER") return t.paymentMethod === "BANK_TRANSFER" || t.category === "Bank Transfer";
        if (quickTab === "SPLIT") return t.paymentMethod === "SPLIT" || t.category === "Split Payment";
        return true;
      })
      .filter((t) => statusFilter === "ALL" || (t.status || "SUCCESS").toUpperCase() === statusFilter)
      .filter((t) => !dateFrom || t.date >= dateFrom)
      .filter((t) => !dateTo || t.date <= dateTo)
      .filter((t) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          (t.category || "").toLowerCase().includes(q) ||
          (t.description || "").toLowerCase().includes(q) ||
          (t.counterparty || "").toLowerCase().includes(q) ||
          (t.referenceId || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "date-desc") return new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date);
        if (sortBy === "date-asc") return new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date);
        if (sortBy === "amount-desc") return Number(b.amount) - Number(a.amount);
        if (sortBy === "amount-asc") return Number(a.amount) - Number(b.amount);
        return 0;
      });
  }, [transactions, quickTab, statusFilter, dateFrom, dateTo, search, sortBy]);

  const totals = useMemo(() => {
    const ok = filtered.filter((t) => (t.status || "SUCCESS") !== "FAILED");
    const inc = ok.filter((t) => t.type === "INCOME").reduce((s, t) => s + Number(t.amount), 0);
    const exp = ok.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
    return { inc, exp, net: inc - exp };
  }, [filtered]);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      amount: parseFloat(form.amount),
      type: form.type,
      category: form.category,
      description: form.description,
      date: form.date,
    };
    try {
      if (editingId) {
        await updateTransaction(editingId, payload);
        showToast("Transaction updated", "success");
      } else {
        await createTransaction(payload);
        showToast("Transaction added", "success");
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm());
      load();
    } catch (err) {
      showToast(err.message || "Failed to save transaction", "error");
    }
  };

  const handleEdit = (e, t) => {
    e.stopPropagation();
    setEditingId(t.id);
    setForm({
      amount: String(t.amount),
      type: t.type,
      category: t.category,
      description: t.description || "",
      date: t.date,
    });
    setFormOpen(true);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteTransaction(id);
      showToast("Transaction deleted", "info");
      load();
    } catch (err) {
      showToast(err.message || "Failed to delete", "error");
    }
  };

  const toReceipt = (t) => ({
    referenceId: t.referenceId,
    amount: t.amount,
    status: t.status || "SUCCESS",
    date: t.createdAt || t.date,
    counterparty: t.counterparty || t.category,
    paymentMethod: t.paymentMethod || "MANUAL",
    category: t.category,
    description: t.description,
    sandbox: true,
  });

  return (
    <AppShell>
      <PageHeader
        title="Transaction History"
        subtitle="Search, filter, inspect details & download receipts"
        right={
          <>
            <Link to="/analytics" className="fs-btn fs-btn-ghost fs-btn-sm">
              <BarChart3 size={15} /> Analytics
            </Link>
            <Link to="/reports" className="fs-btn fs-btn-ghost fs-btn-sm">
              <FileText size={15} /> Reports
            </Link>
            <button
              type="button"
              className="fs-btn fs-btn-primary fs-btn-sm"
              onClick={() => { setEditingId(null); setForm(emptyForm()); setFormOpen(true); }}
            >
              <Plus size={15} /> Add Entry
            </button>
          </>
        }
      />

      {error && <p className="auth-error" style={{ marginBottom: 14 }}>{error}</p>}

      <div className="tx-summary-row">
        <div className="fs-card" style={{ padding: "16px 20px" }}>
          <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>Filtered Received / Income</span>
          <strong style={{ display: "block", fontSize: 22, fontFamily: "var(--font-display)", color: "var(--color-success)", marginTop: 2 }}>
            {formatINR(totals.inc)}
          </strong>
        </div>
        <div className="fs-card" style={{ padding: "16px 20px" }}>
          <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>Filtered Sent / Expense</span>
          <strong style={{ display: "block", fontSize: 22, fontFamily: "var(--font-display)", color: "var(--color-danger)", marginTop: 2 }}>
            {formatINR(totals.exp)}
          </strong>
        </div>
        <div className="fs-card" style={{ padding: "16px 20px" }}>
          <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>Net Cashflow</span>
          <strong style={{ display: "block", fontSize: 22, fontFamily: "var(--font-display)", color: "var(--color-primary)", marginTop: 2 }}>
            {formatINR(totals.net)}
          </strong>
        </div>
      </div>

      <div className="tx-pills">
        {QUICK_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tx-pill ${quickTab === t.id ? "active" : ""}`}
            onClick={() => setQuickTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="fs-card">
        <div className="tx-toolbar">
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <Search size={16} style={{ position: "absolute", left: 12, color: "var(--color-text-muted)" }} />
            <input
              className="fs-input"
              style={{ paddingLeft: 38 }}
              placeholder="Search name, description, or FSN ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="fs-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILED">Failed</option>
            <option value="PENDING">Pending</option>
          </select>
          <input className="fs-input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="From date" />
          <input className="fs-input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="To date" />
          <select className="fs-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        {loading ? (
          <div className="fs-skeleton" style={{ height: 220 }} />
        ) : filtered.length === 0 ? (
          <p className="empty-state">No transactions match your filters.</p>
        ) : (
          <div className="tx-table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Details</th>
                  <th>Transaction ID</th>
                  <th>Method</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const isIncome = t.type === "INCOME";
                  const status = (t.status || "SUCCESS").toUpperCase();
                  const isFailed = status === "FAILED";
                  return (
                    <tr key={t.id} onClick={() => setSelectedReceipt(toReceipt(t))}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span className={`dash-tx-icon ${isFailed ? "failed" : isIncome ? "income" : "expense"}`} style={{ width: 34, height: 34 }}>
                            {isIncome ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                          </span>
                          <div>
                            <strong style={{ display: "block", fontSize: 13.5 }}>
                              {t.counterparty || t.category}
                            </strong>
                            <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                              {t.category}{t.description ? ` — ${t.description}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--color-text-muted)" }}>
                        {t.referenceId}
                      </td>
                      <td>
                        <span className="fs-badge fs-badge-primary" style={{ fontSize: 10.5 }}>
                          {(t.paymentMethod || "MANUAL").replace("_", " ")}
                        </span>
                      </td>
                      <td style={{ color: "var(--color-text-muted)", fontSize: 13 }}>{formatDate(t.date)}</td>
                      <td>
                        <span className={`fs-badge ${status === "SUCCESS" ? "fs-badge-success" : status === "FAILED" ? "fs-badge-danger" : "fs-badge-warning"}`}>
                          {status}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 700, whiteSpace: "nowrap", color: isFailed ? "var(--color-text-muted)" : isIncome ? "var(--color-success)" : "var(--color-danger)" }}>
                        {isFailed ? "" : isIncome ? "+" : "-"}{formatINR(t.amount)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 5 }}>
                          <button
                            type="button"
                            className="fs-icon-btn"
                            style={{ width: 30, height: 30, borderRadius: 8 }}
                            title="Download Receipt"
                            onClick={(e) => { e.stopPropagation(); downloadReceiptPdf(toReceipt(t)); }}
                          >
                            <Download size={14} />
                          </button>
                          {t.paymentMethod === "MANUAL" && (
                            <button
                              type="button"
                              className="fs-icon-btn"
                              style={{ width: 30, height: 30, borderRadius: 8 }}
                              title="Edit"
                              onClick={(e) => handleEdit(e, t)}
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="fs-icon-btn"
                            style={{ width: 30, height: 30, borderRadius: 8, color: "var(--color-danger)" }}
                            title="Delete"
                            onClick={(e) => handleDelete(e, t.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      {formOpen && (
        <div className="fs-modal-backdrop" onClick={() => setFormOpen(false)}>
          <div className="fs-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>{editingId ? "Edit Transaction" : "Add Manual Transaction"}</h3>
              <button type="button" className="fs-icon-btn" onClick={() => setFormOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="fs-field">
                  <label className="fs-label">Amount (₹)</label>
                  <input className="fs-input" type="number" step="0.01" min="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div className="fs-field">
                  <label className="fs-label">Type</label>
                  <select className="fs-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="EXPENSE">Expense / Sent</option>
                    <option value="INCOME">Income / Received</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="fs-field">
                  <label className="fs-label">Category</label>
                  <select className="fs-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="fs-field">
                  <label className="fs-label">Date</label>
                  <input className="fs-input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
              </div>
              <div className="fs-field">
                <label className="fs-label">Description</label>
                <input className="fs-input" placeholder="Optional note" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="fs-btn fs-btn-primary">{editingId ? "Update" : "Save Entry"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ReceiptModal open={Boolean(selectedReceipt)} onClose={() => setSelectedReceipt(null)} item={selectedReceipt} />
    </AppShell>
  );
}

export default Transactions;
