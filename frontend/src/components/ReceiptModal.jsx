import { X, Download, Printer, Copy, CheckCircle2, XCircle, Clock } from "lucide-react";
import { downloadReceiptPdf } from "../utils/receipt";
import { formatINR, formatDateTime } from "../utils/format";
import { useToast } from "../context/ToastContext";

function ReceiptModal({ open, onClose, item }) {
  const { showToast } = useToast();
  if (!open || !item) return null;

  const status = String(item.status || "SUCCESS").toUpperCase();
  const isSuccess = status === "SUCCESS";
  const isFailed = status === "FAILED";

  const copyId = () => {
    navigator.clipboard?.writeText(item.referenceId || "");
    showToast("Transaction ID copied!", "success");
  };

  return (
    <div className="fs-modal-backdrop" onClick={onClose}>
      <div className="fs-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="fs-modal-header">
          <h3>Transaction Receipt</h3>
          <button type="button" className="fs-icon-btn no-print" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ textAlign: "center", padding: "10px 0 18px" }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: "50%",
              margin: "0 auto 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isSuccess ? "var(--color-success-bg)" : isFailed ? "var(--color-danger-bg)" : "var(--color-warning-bg)",
              color: isSuccess ? "var(--color-success)" : isFailed ? "var(--color-danger)" : "var(--color-warning)",
            }}
          >
            {isSuccess ? <CheckCircle2 size={30} /> : isFailed ? <XCircle size={30} /> : <Clock size={30} />}
          </div>
          <p style={{ margin: 0, fontSize: 30, fontWeight: 800, fontFamily: "var(--font-display)" }}>
            {formatINR(item.amount)}
          </p>
          <span
            className={`fs-badge ${isSuccess ? "fs-badge-success" : isFailed ? "fs-badge-danger" : "fs-badge-warning"}`}
            style={{ marginTop: 8 }}
          >
            {status}
          </span>
        </div>

        <div
          style={{
            background: "var(--color-surface-subtle)",
            border: "1px solid var(--color-border)",
            borderRadius: 16,
            padding: "14px 16px",
            display: "flex",
            flexDirection: "column",
            gap: 11,
            fontSize: 13.5,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <span style={{ color: "var(--color-text-muted)" }}>Transaction ID</span>
            <span style={{ fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
              {item.referenceId || "—"}
              {item.referenceId && (
                <button
                  type="button"
                  onClick={copyId}
                  className="no-print"
                  style={{ border: "none", background: "transparent", color: "var(--color-primary)", cursor: "pointer", padding: 2, display: "flex" }}
                >
                  <Copy size={14} />
                </button>
              )}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <span style={{ color: "var(--color-text-muted)" }}>Date &amp; Time</span>
            <span style={{ fontWeight: 600 }}>{formatDateTime(item.date)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <span style={{ color: "var(--color-text-muted)" }}>Counterparty</span>
            <span style={{ fontWeight: 600 }}>{item.counterparty || item.category || "—"}</span>
          </div>
          {item.counterpartyId && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-text-muted)" }}>Account / UPI / Mobile</span>
              <span style={{ fontWeight: 600 }}>{item.counterpartyId}</span>
            </div>
          )}
          {item.sourceLabel && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-text-muted)" }}>Paid From</span>
              <span style={{ fontWeight: 600 }}>{item.sourceLabel}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <span style={{ color: "var(--color-text-muted)" }}>Method</span>
            <span style={{ fontWeight: 600 }}>{item.paymentMethod || "MANUAL"}</span>
          </div>
          {item.category && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-text-muted)" }}>Category</span>
              <span style={{ fontWeight: 600 }}>{item.category}</span>
            </div>
          )}
          {item.description && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-text-muted)" }}>Note</span>
              <span style={{ fontWeight: 500, textAlign: "right", maxWidth: "60%" }}>{item.description}</span>
            </div>
          )}
          {item.failureReason && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-danger)" }}>Reason</span>
              <span style={{ fontWeight: 600, color: "var(--color-danger)", textAlign: "right", maxWidth: "60%" }}>
                {item.failureReason}
              </span>
            </div>
          )}
        </div>

        <div className="fs-alert fs-alert-sandbox" style={{ marginTop: 14, fontSize: 12 }}>
          FinSync Sandbox Demo Receipt &mdash; Recorded in your database; no real funds moved.
        </div>

        <div className="no-print" style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button
            type="button"
            className="fs-btn fs-btn-primary"
            style={{ flex: 1 }}
            onClick={() => downloadReceiptPdf(item)}
          >
            <Download size={16} /> Download PDF
          </button>
          <button
            type="button"
            className="fs-btn fs-btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={16} /> Print
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReceiptModal;
