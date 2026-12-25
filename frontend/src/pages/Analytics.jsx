import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { getTransactions } from "../api/transactions";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import { formatINR } from "../utils/format";

const CHART_COLORS = ["#6C3BF5", "#EC4899", "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6"];

function getLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-IN", { month: "short" }),
    });
  }
  return months;
}

function Analytics() {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getTransactions().then(setTransactions).catch((e) => setError(e.message));
  }, []);

  const valid = useMemo(
    () => transactions.filter((t) => (t.status || "SUCCESS") !== "FAILED"),
    [transactions]
  );

  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${now.getMonth()}`;

  const thisMonthExpenses = useMemo(
    () =>
      valid.filter((t) => {
        const d = new Date(t.date);
        return t.type === "EXPENSE" && `${d.getFullYear()}-${d.getMonth()}` === thisMonthKey;
      }),
    [valid, thisMonthKey]
  );

  const totalIncome = valid.filter((t) => t.type === "INCOME").reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = valid.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
  const thisMonthTotal = thisMonthExpenses.reduce((s, t) => s + Number(t.amount), 0);
  const avgDaily = now.getDate() > 0 ? thisMonthTotal / now.getDate() : 0;
  const highestExpense = valid
    .filter((t) => t.type === "EXPENSE")
    .reduce((max, t) => (Number(t.amount) > Number(max?.amount ?? 0) ? t : max), null);

  const trendData = useMemo(() => {
    return getLastSixMonths().map((m) => {
      const mTx = valid.filter((t) => {
        const d = new Date(t.date);
        return `${d.getFullYear()}-${d.getMonth()}` === m.key;
      });
      return {
        month: m.label,
        Income: mTx.filter((t) => t.type === "INCOME").reduce((s, t) => s + Number(t.amount), 0),
        Expense: mTx.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0),
      };
    });
  }, [valid]);

  const categoryData = useMemo(() => {
    const map = {};
    thisMonthExpenses.forEach((t) => {
      map[t.category] = (map[t.category] || 0) + Number(t.amount);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [thisMonthExpenses]);

  return (
    <AppShell>
      <PageHeader title="Analytics" subtitle="Interactive spending patterns & cashflow insights" />
      {error && <p className="auth-error" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="dash-kpi-grid" style={{ marginBottom: 22 }}>
        <div className="fs-card dash-kpi-card">
          <div className="dash-kpi-meta">
            <span>Total Income</span>
            <strong style={{ color: "var(--color-success)" }}>{formatINR(totalIncome)}</strong>
          </div>
        </div>
        <div className="fs-card dash-kpi-card">
          <div className="dash-kpi-meta">
            <span>Total Expense</span>
            <strong style={{ color: "var(--color-danger)" }}>{formatINR(totalExpense)}</strong>
          </div>
        </div>
        <div className="fs-card dash-kpi-card">
          <div className="dash-kpi-meta">
            <span>Avg Daily Spend</span>
            <strong>{formatINR(avgDaily)}</strong>
          </div>
        </div>
        <div className="fs-card dash-kpi-card">
          <div className="dash-kpi-meta">
            <span>Highest Expense</span>
            <strong>{formatINR(highestExpense?.amount ?? 0)}</strong>
          </div>
        </div>
      </div>

      <div className="dash-charts-grid">
        <div className="fs-card">
          <h2 style={{ margin: "0 0 16px", fontSize: 17 }}>6-Month Income vs Expense</h2>
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="month" stroke="var(--color-text-muted)" fontSize={12} />
                <YAxis stroke="var(--color-text-muted)" fontSize={12} />
                <Tooltip
                  formatter={(v) => formatINR(v)}
                  contentStyle={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 12,
                  }}
                />
                <Legend />
                <Bar dataKey="Income" fill="#16A34A" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Expense" fill="#6C3BF5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fs-card">
          <h2 style={{ margin: "0 0 16px", fontSize: 17 }}>Category Share (This Month)</h2>
          {categoryData.length === 0 ? (
            <p className="empty-state" style={{ paddingTop: 90 }}>No expenses recorded this month.</p>
          ) : (
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={100}
                    paddingAngle={4}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default Analytics;
