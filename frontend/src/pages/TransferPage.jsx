import { useEffect, useState } from "react";
import {
  Smartphone,
  AtSign,
  Landmark,
  Wallet,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Copy,
  Download,
  Printer,
  ShieldAlert,
  Plus,
  Send,
  RotateCcw,
} from "lucide-react";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import AddBankModal from "../components/AddBankModal";
import ReceiptModal from "../components/ReceiptModal";
import { getBankAccounts } from "../api/bankAccounts";
import { getWallet } from "../api/wallet";
import { executeTransfer, getTransfers } from "../api/transfers";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { useToast } from "../context/ToastContext";
import { formatINR, formatDateTime, getInitials } from "../utils/format";
import { downloadReceiptPdf } from "../utils/receipt";
import "./TransferPage.css";

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function TransferPage({ defaultMode = "MOBILE" }) {
  const { user } = useAuth();
  const { refreshUnread } = useNotifications();
  const { showToast } = useToast();

  const [mode, setMode] = useState(defaultMode);
  const [step, setStep] = useState("form"); // form | review | processing | result
  const [banks, setBanks] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [history, setHistory] = useState([]);

  const [fundingSource, setFundingSource] = useState("BANK"); // BANK | WALLET
  const [sourceBankId, setSourceBankId] = useState(null);
  const [receiverName, setReceiverName] = useState("");
  const [receiverIdentifier, setReceiverIdentifier] = useState("");
  const [receiverIfsc, setReceiverIfsc] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [addBankOpen, setAddBankOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    setMode(defaultMode);
    setStep("form");
    setError("");
  }, [defaultMode]);

  const loadData = async () => {
    try {
      const [bankList, walletData, txList] = await Promise.all([
        getBankAccounts(),
        getWallet(),
        getTransfers(),
      ]);
      setBanks(bankList);
      setWalletBalance(Number(walletData?.balance ?? 0));
      setHistory(txList);

      if (bankList.length > 0 && !sourceBankId) {
        setSourceBankId(bankList[0].id);
        setFundingSource("BANK");
      } else if (bankList.length === 0) {
        setFundingSource("WALLET");
      }
    } catch (err) {
      setError(err.message || "Failed to load accounts.");
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedBank = banks.find((b) => b.id === sourceBankId) || banks[0] || null;
  const availableBalance =
    fundingSource === "WALLET" ? walletBalance : Number(selectedBank?.balance ?? 0);

  const identifierLabel =
    mode === "MOBILE"
      ? "Receiver Mobile Number"
      : mode === "UPI"
      ? "Receiver UPI ID"
      : "Receiver Account Number";
  const identifierPlaceholder =
    mode === "MOBILE"
      ? "e.g. 9876543210"
      : mode === "UPI"
      ? "e.g. friend@finsync"
      : "e.g. 987654321012";

  const handleProceedReview = (e) => {
    e.preventDefault();
    setError("");

    const amt = parseFloat(amount);
    if (!receiverName.trim()) {
      setError("Please enter the receiver's name.");
      return;
    }
    if (!receiverIdentifier.trim()) {
      setError(`Please enter ${identifierLabel.toLowerCase()}.`);
      return;
    }
    if (mode === "MOBILE" && !/^\d{10}$/.test(receiverIdentifier.replace(/\D/g, ""))) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (mode === "BANK_ACCOUNT" && receiverIfsc.trim() && !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(receiverIfsc.trim())) {
      setError("Please enter a valid 11-character IFSC code (e.g. SBIN0001234).");
      return;
    }
    if (!amt || amt < 1) {
      setError("Minimum transfer amount is ₹1.00.");
      return;
    }
    if (fundingSource === "BANK" && !selectedBank) {
      setError("Please link a sandbox bank account or switch to FinSync Wallet.");
      return;
    }

    setStep("review");
  };

  const handleConfirmPay = async () => {
    setStep("processing");
    setError("");
    try {
      const payload = {
        fundingSource,
        sourceBankAccountId: fundingSource === "BANK" ? selectedBank?.id : null,
        transferMode: mode,
        receiverName: receiverName.trim(),
        receiverIdentifier: receiverIdentifier.trim(),
        receiverIfsc: mode === "BANK_ACCOUNT" ? receiverIfsc.trim().toUpperCase() : null,
        amount: parseFloat(amount),
        description: description.trim() || undefined,
      };
      const [res] = await Promise.all([executeTransfer(payload), wait(1200)]);
      setResult(res);
      setStep("result");
      await Promise.all([loadData(), refreshUnread()]);
      if (res.status === "SUCCESS") {
        showToast(`Transferred ${formatINR(res.amount)} (Sandbox)`, "success");
      } else {
        showToast(res.failureReason || "Transfer failed", "error");
      }
    } catch (err) {
      setResult({
        status: "FAILED",
        amount: parseFloat(amount),
        receiverName: receiverName.trim(),
        receiverIdentifier: receiverIdentifier.trim(),
        referenceId: "FSN-ERR",
        failureReason: err.message || "Network or server error occurred.",
        createdAt: new Date().toISOString(),
      });
      setStep("result");
    }
  };

  const resetWizard = () => {
    setStep("form");
    setResult(null);
    setAmount("");
    setDescription("");
    setError("");
  };

  const receiptObj = result
    ? {
        referenceId: result.referenceId,
        amount: result.amount,
        status: result.status,
        date: result.createdAt,
        counterparty: result.receiverName,
        counterpartyId: result.receiverIdentifier,
        sourceLabel: result.sourceLabel,
        paymentMethod: result.fundingSource === "WALLET" ? "WALLET" : result.transferMode,
        category: result.transferMode === "BANK_ACCOUNT" ? "Bank Transfer" : "Transfer",
        description: result.description,
        failureReason: result.failureReason,
        sandbox: true,
      }
    : null;

  return (
    <AppShell>
      <PageHeader
        title={mode === "BANK_ACCOUNT" ? "Bank Transfer (A-to-B)" : "Send Money"}
        subtitle="Fast sandbox transfers via Mobile, UPI ID, or Bank Account"
        right={
          <button
            type="button"
            className="fs-btn fs-btn-secondary fs-btn-sm"
            onClick={() => setAddBankOpen(true)}
          >
            <Plus size={15} /> Link Bank Account
          </button>
        }
      />

      <div className="fs-alert fs-alert-sandbox" style={{ marginBottom: 20 }}>
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Sandbox / Demo Payment Mode:</strong> No real bank or UPI network is connected. Transfers are securely recorded in your FinSync MySQL database, debit your selected demo account, and auto-credit registered FinSync receivers.
        </div>
      </div>

      <div className="tr-grid">
        {/* Main Wizard Card */}
        <div className="fs-card">
          {step === "form" && (
            <>
              <div className="tr-mode-tabs">
                <button
                  type="button"
                  className={`tr-mode-tab ${mode === "MOBILE" ? "active" : ""}`}
                  onClick={() => { setMode("MOBILE"); setError(""); }}
                >
                  <Smartphone size={16} /> Mobile
                </button>
                <button
                  type="button"
                  className={`tr-mode-tab ${mode === "UPI" ? "active" : ""}`}
                  onClick={() => { setMode("UPI"); setError(""); }}
                >
                  <AtSign size={16} /> UPI ID
                </button>
                <button
                  type="button"
                  className={`tr-mode-tab ${mode === "BANK_ACCOUNT" ? "active" : ""}`}
                  onClick={() => { setMode("BANK_ACCOUNT"); setError(""); }}
                >
                  <Landmark size={16} /> Bank A-to-B
                </button>
              </div>

              <form onSubmit={handleProceedReview} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Source Account Selector */}
                <div className="fs-field">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label className="fs-label">Select Source Account (Account A)</label>
                    <span style={{ fontSize: 12.5, color: "var(--color-primary)", fontWeight: 700 }}>
                      Available: {formatINR(availableBalance)}
                    </span>
                  </div>
                  <div className="tr-source-list">
                    {banks.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`tr-source-option ${fundingSource === "BANK" && selectedBank?.id === b.id ? "selected" : ""}`}
                        onClick={() => { setFundingSource("BANK"); setSourceBankId(b.id); }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ width: 36, height: 36, borderRadius: 10, background: "var(--color-primary-light)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Landmark size={18} />
                          </span>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--color-text)" }}>
                              {b.bankName} {b.maskedNumber}
                            </div>
                            <div style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                              {b.ifscCode} &bull; {b.accountType}
                            </div>
                          </div>
                        </div>
                        <strong style={{ fontSize: 14, color: "var(--color-text)" }}>{formatINR(b.balance)}</strong>
                      </button>
                    ))}

                    <button
                      type="button"
                      className={`tr-source-option ${fundingSource === "WALLET" ? "selected" : ""}`}
                      onClick={() => setFundingSource("WALLET")}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ width: 36, height: 36, borderRadius: 10, background: "var(--color-success-bg)", color: "var(--color-success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <Wallet size={18} />
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--color-text)" }}>
                            FinSync Wallet
                          </div>
                          <div style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                            Instant sandbox balance
                          </div>
                        </div>
                      </div>
                      <strong style={{ fontSize: 14, color: "var(--color-text)" }}>{formatINR(walletBalance)}</strong>
                    </button>
                  </div>
                </div>

                {/* Receiver Details */}
                <div className="fs-field">
                  <label className="fs-label">Receiver Name (Account B)</label>
                  <input
                    className="fs-input"
                    required
                    placeholder="e.g. Priya Nair"
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: mode === "BANK_ACCOUNT" ? "1.3fr 1fr" : "1fr", gap: 12 }}>
                  <div className="fs-field">
                    <label className="fs-label">{identifierLabel}</label>
                    <input
                      className="fs-input"
                      required
                      placeholder={identifierPlaceholder}
                      value={receiverIdentifier}
                      onChange={(e) => setReceiverIdentifier(e.target.value)}
                    />
                  </div>
                  {mode === "BANK_ACCOUNT" && (
                    <div className="fs-field">
                      <label className="fs-label">IFSC Code (Optional)</label>
                      <input
                        className="fs-input"
                        placeholder="e.g. SBIN0001234"
                        value={receiverIfsc}
                        onChange={(e) => setReceiverIfsc(e.target.value.toUpperCase())}
                      />
                    </div>
                  )}
                </div>

                {/* Amount */}
                <div className="fs-field">
                  <label className="fs-label">Amount (INR)</label>
                  <div className="tr-amount-box">
                    <span>₹</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="tr-chips" style={{ marginTop: 4 }}>
                    {[500, 1000, 2000, 5000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        className="fs-btn fs-btn-ghost fs-btn-sm"
                        onClick={() => setAmount(String(v))}
                      >
                        ₹{v.toLocaleString("en-IN")}
                      </button>
                    ))}
                  </div>
                  {parseFloat(amount) > availableBalance && (
                    <span style={{ fontSize: 12, color: "var(--color-warning)", fontWeight: 600 }}>
                      Note: Amount exceeds available balance ({formatINR(availableBalance)}). Confirming will record a failed payment with reason for demo testing.
                    </span>
                  )}
                </div>

                <div className="fs-field">
                  <label className="fs-label">Description (Optional)</label>
                  <input
                    className="fs-input"
                    placeholder="e.g. Rent share, Dinner, Invoice #12"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" className="fs-btn fs-btn-primary" style={{ padding: 14, fontSize: 15 }}>
                  Review Transfer Details <ArrowRight size={17} />
                </button>
              </form>
            </>
          )}

          {step === "review" && (
            <div className="tr-review-card">
              <span className="fs-badge fs-badge-sandbox" style={{ alignSelf: "center" }}>
                Confirm Sandbox Transfer
              </span>
              <h2 style={{ margin: 0, fontSize: 22 }}>Review Payment Details</h2>
              <p style={{ margin: 0, fontSize: 34, fontWeight: 800, fontFamily: "var(--font-display)", color: "var(--color-primary)" }}>
                {formatINR(amount)}
              </p>

              <div className="tr-route-viz">
                <div className="tr-route-node">
                  <span className="tr-route-avatar">{getInitials(user?.name)}</span>
                  <strong style={{ fontSize: 13 }}>{fundingSource === "WALLET" ? "FinSync Wallet" : selectedBank?.bankName}</strong>
                  <span style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                    {fundingSource === "WALLET" ? "Account A" : selectedBank?.maskedNumber}
                  </span>
                </div>
                <ArrowRight size={22} color="var(--color-primary)" />
                <div className="tr-route-node">
                  <span className="tr-route-avatar" style={{ background: "linear-gradient(135deg,#0EA5E9,#2563EB)" }}>
                    {getInitials(receiverName)}
                  </span>
                  <strong style={{ fontSize: 13 }}>{receiverName}</strong>
                  <span style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>{receiverIdentifier}</span>
                </div>
              </div>

              <div className="tr-detail-list">
                <div className="tr-detail-row">
                  <span>Transfer Mode</span>
                  <strong>{mode.replace("_", " ")}</strong>
                </div>
                <div className="tr-detail-row">
                  <span>Available Balance</span>
                  <strong>{formatINR(availableBalance)}</strong>
                </div>
                {mode === "BANK_ACCOUNT" && receiverIfsc && (
                  <div className="tr-detail-row">
                    <span>Receiver IFSC</span>
                    <strong>{receiverIfsc}</strong>
                  </div>
                )}
                <div className="tr-detail-row">
                  <span>Description</span>
                  <strong>{description.trim() || "—"}</strong>
                </div>
                <div className="tr-detail-row">
                  <span>Environment</span>
                  <strong style={{ color: "#d97706" }}>Sandbox / Demo</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button type="button" className="fs-btn fs-btn-ghost" style={{ flex: 1 }} onClick={() => setStep("form")}>
                  Edit Details
                </button>
                <button type="button" className="fs-btn fs-btn-primary" style={{ flex: 1.6, padding: 14 }} onClick={handleConfirmPay}>
                  <Send size={16} /> Confirm Payment
                </button>
              </div>
            </div>
          )}

          {step === "processing" && (
            <div className="tr-status-stage">
              <div className="tr-pulse-wrap">
                <span className="tr-pulse-ring" />
                <span className="tr-pulse-ring" />
                <div className="tr-status-circle processing">
                  <Send size={28} />
                </div>
              </div>
              <h2 style={{ margin: 0 }}>Processing Payment...</h2>
              <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: 14 }}>
                Transferring {formatINR(amount)} to {receiverName} via FinSync Sandbox
              </p>
            </div>
          )}

          {step === "result" && result && (
            <div className="tr-status-stage">
              <div className={`tr-status-circle ${result.status === "SUCCESS" ? "success" : "failed"}`}>
                {result.status === "SUCCESS" ? <CheckCircle2 size={38} /> : <XCircle size={38} />}
              </div>

              <span className={`fs-badge ${result.status === "SUCCESS" ? "fs-badge-success" : "fs-badge-danger"}`}>
                {result.status === "SUCCESS" ? "Payment Successful" : "Payment Failed"}
              </span>

              <p style={{ margin: 0, fontSize: 36, fontWeight: 800, fontFamily: "var(--font-display)" }}>
                {formatINR(result.amount)}
              </p>

              <p style={{ margin: 0, fontSize: 14.5, color: "var(--color-text-secondary)" }}>
                {result.status === "SUCCESS"
                  ? `Sent to ${result.receiverName}`
                  : result.failureReason || "Transfer could not be completed."}
              </p>

              <div className="tr-detail-list" style={{ width: "100%" }}>
                <div className="tr-detail-row">
                  <span>Transaction ID</span>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {result.referenceId}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(result.referenceId);
                        showToast("Transaction ID copied!", "success");
                      }}
                      style={{ border: "none", background: "transparent", color: "var(--color-primary)", cursor: "pointer", display: "flex" }}
                    >
                      <Copy size={14} />
                    </button>
                  </strong>
                </div>
                <div className="tr-detail-row">
                  <span>Date &amp; Time</span>
                  <strong>{formatDateTime(result.createdAt)}</strong>
                </div>
                <div className="tr-detail-row">
                  <span>Paid From</span>
                  <strong>{result.sourceLabel || "—"}</strong>
                </div>
                <div className="tr-detail-row">
                  <span>Receiver</span>
                  <strong>{result.receiverName} ({result.receiverIdentifier})</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, width: "100%", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="fs-btn fs-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => downloadReceiptPdf(receiptObj)}
                >
                  <Download size={16} /> Receipt PDF
                </button>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => window.print()}>
                  <Printer size={16} /> Print
                </button>
                <button type="button" className="fs-btn fs-btn-primary" style={{ flex: 1 }} onClick={resetWizard}>
                  <RotateCcw size={16} /> {result.status === "SUCCESS" ? "New Transfer" : "Try Again"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Transfer History */}
        <div className="fs-card">
          <div className="dash-section-head">
            <h2>Transfer History</h2>
            <span className="fs-badge fs-badge-primary">{history.length} total</span>
          </div>
          {history.length === 0 ? (
            <p className="empty-state">No transfers yet. Complete your first sandbox A-to-B transfer on the left.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 540, overflowY: "auto" }}>
              {history.map((t) => {
                const isSent = t.direction === "SENT";
                const isFailed = t.status === "FAILED";
                return (
                  <div
                    key={t.id}
                    className="tr-hist-item"
                    onClick={() =>
                      setSelectedReceipt({
                        referenceId: t.referenceId,
                        amount: t.amount,
                        status: t.status,
                        date: t.createdAt,
                        counterparty: isSent ? t.receiverName : t.senderName,
                        counterpartyId: isSent ? t.receiverIdentifier : t.senderIdentifier,
                        sourceLabel: t.sourceLabel,
                        paymentMethod: t.fundingSource === "WALLET" ? "WALLET" : t.transferMode,
                        category: t.transferMode === "BANK_ACCOUNT" ? "Bank Transfer" : "Transfer",
                        description: t.description,
                        failureReason: t.failureReason,
                        sandbox: true,
                      })
                    }
                  >
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: isFailed ? "var(--color-danger-bg)" : isSent ? "var(--color-primary-light)" : "var(--color-success-bg)",
                        color: isFailed ? "var(--color-danger)" : isSent ? "var(--color-primary)" : "var(--color-success)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 13,
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(isSent ? t.receiverName : t.senderName)}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {isSent ? `To ${t.receiverName}` : `From ${t.senderName}`}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                        {t.referenceId} &bull; {formatDateTime(t.createdAt)}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: isFailed ? "var(--color-danger)" : isSent ? "var(--color-text)" : "var(--color-success)",
                        }}
                      >
                        {isFailed ? "" : isSent ? "-" : "+"}{formatINR(t.amount)}
                      </div>
                      <span
                        className={`fs-badge ${isFailed ? "fs-badge-danger" : "fs-badge-success"}`}
                        style={{ fontSize: 10, padding: "2px 6px" }}
                      >
                        {t.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <AddBankModal
        open={addBankOpen}
        onClose={() => setAddBankOpen(false)}
        onAdded={loadData}
        defaultHolderName={user?.name || ""}
      />
      <ReceiptModal open={Boolean(selectedReceipt)} onClose={() => setSelectedReceipt(null)} item={selectedReceipt} />
    </AppShell>
  );
}

export default TransferPage;
