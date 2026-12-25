import { useEffect, useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { Trash2, Plus, Target, X } from "lucide-react";
import {
  getBudgets, createBudget, deleteBudget,
  getSavingsGoals, createSavingsGoal, contributeSavingsGoal, deleteSavingsGoal,
} from "../api/budget";
import { getTransactions } from "../api/transactions";
import { useToast } from "../context/ToastContext";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import { formatINR } from "../utils/format";

const CATEGORIES = ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Health", "Other"];
const CHART_COLORS = ["#6C3BF5", "#EC4899", "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6"];
const now = new Date();

function monthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}`;
}

function Budget() {
  const { showToast } = useToast();
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgetForm, setBudgetForm] = useState({ category: "Food", monthlyLimit: "" });
  const [goalForm, setGoalForm] = useState({ name: "", targetAmount: "", targetDate: "" });
  const [contributeGoal, setContributeGoal] = useState(null);
  const [contributeAmt, setContributeAmt] = useState("500");
  const [error, setError] = useState("");

  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const loadAll = () => {
    getBudgets(month, year).then(setBudgets).catch((e) => setError(e.message));
    getSavingsGoals().then(setGoals).catch((e) => setError(e.message));
    getTransactions().then(setTransactions).catch((e) => setError(e.message));
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddBudget = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await createBudget({
        category: budgetForm.category,
        monthlyLimit: parseFloat(budgetForm.monthlyLimit),
        month, year,
      });
      setBudgetForm({ category: "Food", monthlyLimit: "" });
      showToast("Budget limit saved!", "success");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddGoal = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await createSavingsGoal({
        name: goalForm.name,
        targetAmount: parseFloat(goalForm.targetAmount),
        targetDate: goalForm.targetDate || null,
      });
      setGoalForm({ name: "", targetAmount: "", targetDate: "" });
      showToast("Savings goal created!", "success");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleContributeSubmit = async (e) => {
    e.preventDefault();
    if (!contributeGoal) return;
    const val = parseFloat(contributeAmt);
    if (!val || val <= 0) return;
    try {
      await contributeSavingsGoal(contributeGoal.id, { amount: val });
      showToast(`${formatINR(val)} added to ${contributeGoal.name}`, "success");
      setContributeGoal(null);
      loadAll();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const thisMonthKey = `${year}-${now.getMonth()}`;
  const thisMonthExpenses = transactions.filter(
    (t) => (t.status || "SUCCESS") !== "FAILED" && t.type === "EXPENSE" && monthKey(t.date) === thisMonthKey
  );
  const totalThisMonth = thisMonthExpenses.reduce((sum, t) => sum + Number(t.amount), 0);

  const catMap = {};
  thisMonthExpenses.forEach((t) => {
    catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount);
  });
  const pieData = Object.entries(catMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  return (
    <AppShell>
      <PageHeader title="Budget & Savings Goals" subtitle="Track monthly category limits and grow your savings" />
      {error && <p className="auth-error" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="dash-charts-grid" style={{ marginBottom: 22 }}>
        <div className="fs-card">
          <div className="dash-section-head">
            <h2>This Month Spending</h2>
            <span className="fs-badge fs-badge-primary">{formatINR(totalThisMonth)}</span>
          </div>
          {pieData.length === 0 ? (
            <p className="empty-state" style={{ paddingTop: 70 }}>No expenses this month yet.</p>
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={92} paddingAngle={3}>
                    {pieData.map((entry, idx) => <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="fs-card">
          <h2 style={{ margin: "0 0 14px", fontSize: 17 }}>Set Category Limit</h2>
          <form onSubmit={handleAddBudget} style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 18 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <select className="fs-select" value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input className="fs-input" type="number" step="0.01" min="0.01" placeholder="Limit (₹)" required value={budgetForm.monthlyLimit} onChange={(e) => setBudgetForm({ ...budgetForm, monthlyLimit: e.target.value })} />
            </div>
            <button type="submit" className="fs-btn fs-btn-primary fs-btn-sm">
              <Plus size={15} /> Set Monthly Limit
            </button>
          </form>

          {budgets.length === 0 ? (
            <p className="empty-state">No category limits set for this month.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {budgets.map((b) => {
                const pct = Math.min(100, (Number(b.spent) / Number(b.monthlyLimit)) * 100);
                const over = Number(b.spent) > Number(b.monthlyLimit);
                return (
                  <div key={b.id} style={{ padding: 12, borderRadius: 14, background: "var(--color-surface-subtle)", border: "1px solid var(--color-border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <strong>{b.category}</strong>
                      <button type="button" className="fs-icon-btn" style={{ width: 28, height: 28 }} onClick={() => deleteBudget(b.id).then(loadAll)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="sp-progress-track">
                      <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: over ? "var(--color-danger)" : "var(--gradient-btn)" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 5, color: over ? "var(--color-danger)" : "var(--color-text-muted)" }}>
                      <span>{formatINR(b.spent)} spent</span>
                      <span>of {formatINR(b.monthlyLimit)} ({Math.round(pct)}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="fs-card">
        <div className="dash-section-head">
          <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><Target size={18} /> Savings Goals</h2>
        </div>
        <form onSubmit={handleAddGoal} style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr auto", gap: 10, marginBottom: 18 }}>
          <input className="fs-input" required placeholder="Goal name (e.g. Goa Trip)" value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} />
          <input className="fs-input" type="number" step="0.01" min="0.01" required placeholder="Target ₹" value={goalForm.targetAmount} onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })} />
          <input className="fs-input" type="date" value={goalForm.targetDate} onChange={(e) => setGoalForm({ ...goalForm, targetDate: e.target.value })} />
          <button type="submit" className="fs-btn fs-btn-primary">Add Goal</button>
        </form>

        {goals.length === 0 ? (
          <p className="empty-state">No savings goals yet.</p>
        ) : (
          <div className="sp-member-grid">
            {goals.map((g) => {
              const pct = Math.min(100, (Number(g.savedAmount) / Number(g.targetAmount)) * 100);
              return (
                <div key={g.id} className="sp-member-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: 15 }}>{g.name}</strong>
                    <button type="button" className="fs-icon-btn" style={{ width: 28, height: 28 }} onClick={() => deleteSavingsGoal(g.id).then(loadAll)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="sp-progress-track">
                    <div className="sp-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: 12.5, display: "flex", justifyContent: "space-between" }}>
                    <span>{formatINR(g.savedAmount)}</span>
                    <span style={{ color: "var(--color-text-muted)" }}>of {formatINR(g.targetAmount)}</span>
                  </div>
                  <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={() => { setContributeGoal(g); setContributeAmt("500"); }}>
                    + Add Money
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {contributeGoal && (
        <div className="fs-modal-backdrop" onClick={() => setContributeGoal(null)}>
          <div className="fs-modal" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>Add to {contributeGoal.name}</h3>
              <button type="button" className="fs-icon-btn" onClick={() => setContributeGoal(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleContributeSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <input className="fs-input" type="number" step="0.01" min="1" required value={contributeAmt} onChange={(e) => setContributeAmt(e.target.value)} />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => setContributeGoal(null)}>Cancel</button>
                <button type="submit" className="fs-btn fs-btn-primary">Contribute</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default Budget;
