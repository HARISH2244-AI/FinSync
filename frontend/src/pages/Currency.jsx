import { useEffect, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { convertCurrency, getRates } from "../api/currency";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";

const CURRENCIES = [
  { code: "USD", name: "US Dollar", flag: "🇺🇸" },
  { code: "INR", name: "Indian Rupee", flag: "🇮🇳" },
  { code: "EUR", name: "Euro", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound", flag: "🇬🇧" },
  { code: "JPY", name: "Japanese Yen", flag: "🇯🇵" },
  { code: "AED", name: "UAE Dirham", flag: "🇦🇪" },
  { code: "SGD", name: "Singapore Dollar", flag: "🇸🇬" },
  { code: "AUD", name: "Australian Dollar", flag: "🇦🇺" },
  { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦" },
];

function flagFor(code) {
  return CURRENCIES.find((c) => c.code === code)?.flag || "🌐";
}

function Currency() {
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");
  const [amount, setAmount] = useState("100");
  const [result, setResult] = useState(null);
  const [rates, setRates] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const doConvert = async (f, t, amt) => {
    if (!amt || parseFloat(amt) <= 0) return;
    setError("");
    setLoading(true);
    try {
      const data = await convertCurrency(f, t, amt);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    doConvert(from, to, amount);
    getRates("INR").then(setRates).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwap = () => {
    const newFrom = to;
    const newTo = from;
    setFrom(newFrom);
    setTo(newTo);
    doConvert(newFrom, newTo, amount);
  };

  return (
    <AppShell>
      <PageHeader title="Currency Converter" subtitle="Live international exchange rates via FinSync backend" />

      <div className="tr-grid">
        <div className="fs-card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              doConvert(from, to, amount);
            }}
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            <div className="fs-field">
              <label className="fs-label">From Currency</label>
              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 10 }}>
                <select className="fs-select" value={from} onChange={(e) => setFrom(e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.code} - {c.name}</option>
                  ))}
                </select>
                <input className="fs-input" type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center" }}>
              <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={handleSwap}>
                <ArrowLeftRight size={15} /> Swap Currencies
              </button>
            </div>

            <div className="fs-field">
              <label className="fs-label">To Currency</label>
              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 10, alignItems: "center" }}>
                <select className="fs-select" value={to} onChange={(e) => setTo(e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.code} - {c.name}</option>
                  ))}
                </select>
                <div style={{ padding: "11px 14px", borderRadius: 12, background: "var(--color-primary-light)", color: "var(--color-primary)", fontWeight: 800, fontSize: 16, textAlign: "right" }}>
                  {result ? Number(result.convertedAmount).toLocaleString("en-IN") : "—"}
                </div>
              </div>
            </div>

            {error && <p className="auth-error">{error}</p>}
            <button type="submit" className="fs-btn fs-btn-primary" disabled={loading}>
              {loading ? "Converting..." : "Convert Now"}
            </button>
          </form>

          {result && (
            <div style={{ marginTop: 18, padding: 14, borderRadius: 14, background: "var(--color-surface-subtle)", border: "1px solid var(--color-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>1 {result.from} = {Number(result.rate).toFixed(4)} {result.to}</span>
              <span className="fs-badge fs-badge-success">Live Rate</span>
            </div>
          )}
        </div>

        <div className="fs-card">
          <h2 style={{ margin: "0 0 14px", fontSize: 17 }}>Live Exchange Rates (Base: INR)</h2>
          {!rates?.rates ? (
            <p className="empty-state">Live exchange rate service is currently unreachable. Try again shortly.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {Object.entries(rates.rates).map(([cur, val]) => (
                <div key={cur} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 14px", borderRadius: 12, background: "var(--color-surface-subtle)", border: "1px solid var(--color-border)" }}>
                  <span style={{ fontWeight: 600 }}>{flagFor(cur)} {cur}</span>
                  <strong style={{ color: "var(--color-primary)" }}>{val}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default Currency;
