import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Download, FileSpreadsheet } from "lucide-react";
import { getTransactions } from "../api/transactions";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import { formatINR, formatDate } from "../utils/format";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function lastTwelveMonths() {
  const now = new Date();
  const list = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    list.push({
      month: d.getMonth() + 1,
      year: d.getFullYear(),
      label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`,
    });
  }
  return list;
}

function Reports() {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState("");
  const options = lastTwelveMonths();
  const [selected, setSelected] = useState(`${options[0].month}-${options[0].year}`);

  useEffect(() => {
    getTransactions().then(setTransactions).catch((e) => setError(e.message));
  }, []);

  const [month, year] = selected.split("-").map(Number);

  const filtered = useMemo(
    () =>
      transactions
        .filter((t) => {
          const d = new Date(t.date);
          return d.getMonth() + 1 === month && d.getFullYear() === year;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date)),
    [transactions, month, year]
  );

  const valid = filtered.filter((t) => (t.status || "SUCCESS") !== "FAILED");
  const totalIncome = valid.filter((t) => t.type === "INCOME").reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = valid.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
  const label = options.find((o) => `${o.month}-${o.year}` === selected)?.label || "";

  const downloadCsv = () => {
    const header = ["Date", "Reference ID", "Category", "Type", "Status", "Description", "Amount"];
    const rows = filtered.map((t) => [t.date, t.referenceId || "", t.category, t.type, t.status || "SUCCESS", t.description || "", t.amount]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FinSync_Statement_${label.replace(" ", "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPdf = () => {
    const doc = new jsPDF();
    doc.setFillColor(18, 23, 53);
    doc.rect(0, 0, 210, 34, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text("FinSync Monthly Statement", 14, 17);
    doc.setFontSize(10);
    doc.text(`${label} (Sandbox Ledger)`, 14, 26);

    doc.setTextColor(17, 24, 39);
    doc.setFontSize(10);
    doc.text(`Total Income: Rs. ${totalIncome.toFixed(2)}`, 14, 46);
    doc.text(`Total Expense: Rs. ${totalExpense.toFixed(2)}`, 14, 53);
    doc.text(`Net Cashflow: Rs. ${(totalIncome - totalExpense).toFixed(2)}`, 14, 60);

    autoTable(doc, {
      startY: 68,
      head: [["Date", "Ref ID", "Category", "Type", "Status", "Amount"]],
      body: filtered.map((t) => [
        t.date,
        t.referenceId || "-",
        t.category,
        t.type,
        t.status || "SUCCESS",
        `Rs. ${Number(t.amount).toFixed(2)}`,
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [108, 59, 245] },
    });

    doc.save(`FinSync_Statement_${label.replace(" ", "_")}.pdf`);
  };

  return (
    <AppShell>
      <PageHeader
        title="Monthly Reports"
        subtitle="Export FinSync statements in PDF or CSV format"
        right={
          <>
            <button type="button" className="fs-btn fs-btn-primary fs-btn-sm" onClick={downloadPdf}>
              <Download size={15} /> Download PDF
            </button>
            <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={downloadCsv}>
              <FileSpreadsheet size={15} /> Export CSV
            </button>
          </>
        }
      />
      {error && <p className="auth-error" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="fs-card" style={{ marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div className="fs-field" style={{ minWidth: 240 }}>
          <label className="fs-label">Select Statement Month</label>
          <select className="fs-select" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {options.map((o) => (
              <option key={`${o.month}-${o.year}`} value={`${o.month}-${o.year}`}>{o.label}</option>
            ))}
          </select>
        </div>
        <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
          <div>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)", display: "block" }}>Income</span>
            <strong style={{ fontSize: 20, color: "var(--color-success)" }}>{formatINR(totalIncome)}</strong>
          </div>
          <div>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)", display: "block" }}>Expense</span>
            <strong style={{ fontSize: 20, color: "var(--color-danger)" }}>{formatINR(totalExpense)}</strong>
          </div>
          <div>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)", display: "block" }}>Net</span>
            <strong style={{ fontSize: 20, color: "var(--color-primary)" }}>{formatINR(totalIncome - totalExpense)}</strong>
          </div>
        </div>
      </div>

      <div className="fs-card">
        <h2 style={{ margin: "0 0 14px", fontSize: 17 }}>Statement Preview ({filtered.length} entries)</h2>
        {filtered.length === 0 ? (
          <p className="empty-state">No transactions recorded for {label}.</p>
        ) : (
          <div className="tx-table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reference ID</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} style={{ cursor: "default" }}>
                    <td>{formatDate(t.date)}</td>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>{t.referenceId || "—"}</td>
                    <td>{t.category}</td>
                    <td style={{ color: "var(--color-text-muted)" }}>{t.description || "—"}</td>
                    <td><span className={`fs-badge ${(t.status || "SUCCESS") === "FAILED" ? "fs-badge-danger" : "fs-badge-success"}`}>{t.status || "SUCCESS"}</span></td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: t.type === "INCOME" ? "var(--color-success)" : "var(--color-danger)" }}>
                      {t.type === "INCOME" ? "+" : "-"}{formatINR(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default Reports;
