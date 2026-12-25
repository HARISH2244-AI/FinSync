function getLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-IN", { month: "short" }) });
  }
  return months;
}

function MonthlyTrendChart({ transactions }) {
  const months = getLastSixMonths();

  const data = months.map((m) => {
    const monthTx = transactions.filter((t) => {
      const d = new Date(t.date);
      return `${d.getFullYear()}-${d.getMonth()}` === m.key;
    });
    const income = monthTx.filter((t) => t.type === "INCOME").reduce((s, t) => s + Number(t.amount), 0);
    const expense = monthTx.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
    return { ...m, income, expense };
  });

  const maxVal = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));

  return (
    <div className="trend-chart">
      <div className="trend-bars">
        {data.map((d) => (
          <div key={d.key} className="trend-month">
            <div className="trend-bar-pair">
              <div className="trend-bar income" style={{ height: `${(d.income / maxVal) * 100}%` }} title={`Income: ₹${d.income.toFixed(0)}`} />
              <div className="trend-bar expense" style={{ height: `${(d.expense / maxVal) * 100}%` }} title={`Expense: ₹${d.expense.toFixed(0)}`} />
            </div>
            <span className="trend-month-label">{d.label}</span>
          </div>
        ))}
      </div>
      <div className="trend-legend">
        <span><span className="legend-dot" style={{ background: "#22C55E" }} /> Income</span>
        <span><span className="legend-dot" style={{ background: "#EF4444" }} /> Expense</span>
      </div>
    </div>
  );
}

export default MonthlyTrendChart;