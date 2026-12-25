import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ShieldCheck,
  Zap,
  Users,
  Landmark,
  BarChart3,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { apiFetch } from "../api/client";
import FinSyncLogo from "../components/FinSyncLogo";
import MagneticButton from "../components/MagneticButton";
import "./Auth.css";

function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotInput, setForgotInput] = useState("");
  const [forgotMsg, setForgotMsg] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim()) {
      setError("Please enter your registered email or mobile number.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(identifier.trim(), password, remember);
      showToast("Welcome back to FinSync!", "success");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotMsg("");
    setForgotLoading(true);
    try {
      const res = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ identifier: forgotInput }),
      });
      setForgotMsg(res.message);
    } catch (err) {
      setForgotMsg(err.message || "Unable to process request.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <FinSyncLogo size={42} light />

        <div className="auth-hero-body">
          <span className="auth-hero-eyebrow">
            <ShieldCheck size={14} /> JWT Secured &bull; Sandbox Ready
          </span>
          <h2>
            Payments made <span>effortless</span> &amp; smarter.
          </h2>
          <p>
            Send money, simulate A-to-B bank transfers, split bills with friends, track budgets, and monitor every rupee in one sleek platform.
          </p>

          <div className="auth-hero-features">
            <div className="auth-feature-chip">
              <Zap size={18} color="#C4B5FD" />
              <strong>Instant Transfers</strong>
              <span>UPI, Mobile &amp; Bank A-to-B</span>
            </div>
            <div className="auth-feature-chip">
              <Users size={18} color="#93C5FD" />
              <strong>Smart Split Bills</strong>
              <span>Equal &amp; custom settlements</span>
            </div>
            <div className="auth-feature-chip">
              <Landmark size={18} color="#6EE7B7" />
              <strong>Linked Banks</strong>
              <span>Manage sandbox accounts</span>
            </div>
            <div className="auth-feature-chip">
              <BarChart3 size={18} color="#FCD34D" />
              <strong>Live Analytics</strong>
              <span>Charts &amp; PDF statements</span>
            </div>
          </div>
        </div>

        <div className="auth-hero-footer">
          <ShieldCheck size={15} />
          <span>FinSync Sandbox Demo &mdash; No real bank funds are transferred.</span>
        </div>
      </section>

      <section className="auth-form-col">
        <button
          type="button"
          className="fs-icon-btn auth-theme-toggle"
          onClick={toggleTheme}
          title="Toggle light/dark mode"
          data-cursor-hover
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="auth-card">
          <div className="auth-mobile-logo">
            <FinSyncLogo size={36} />
          </div>

          <h1>Welcome back</h1>
          <p className="auth-subtitle">Sign in to your FinSync account to continue</p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="fs-field">
              <label className="fs-label">Mobile Number or Email</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Mail size={17} /></span>
                <input
                  type="text"
                  className="fs-input"
                  placeholder="Email or 10-digit mobile"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="fs-field">
              <label className="fs-label">Password</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Lock size={17} /></span>
                <input
                  type={showPassword ? "text" : "password"}
                  className="fs-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="auth-row">
              <label className="auth-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember me
              </label>
              <button
                type="button"
                className="auth-forgot"
                onClick={() => {
                  setForgotInput(identifier);
                  setForgotMsg("");
                  setForgotOpen(true);
                }}
                data-cursor-hover
              >
                Forgot password?
              </button>
            </div>

            {error && <p className="auth-error">{error}</p>}

            <MagneticButton type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting ? "Signing in..." : "Login to FinSync"}
            </MagneticButton>
          </form>

          <p className="auth-switch">
            New to FinSync? <Link to="/register" data-cursor-hover>Create a new account</Link>
          </p>

          <div className="auth-sandbox-note">
            <ShieldCheck size={15} style={{ flexShrink: 0, color: "var(--color-primary)" }} />
            <span>Authenticated via your Spring Boot JWT backend &amp; MySQL database.</span>
          </div>
        </div>
      </section>

      {forgotOpen && (
        <div className="fs-modal-backdrop" onClick={() => setForgotOpen(false)}>
          <div className="fs-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>Password Recovery</h3>
              <button type="button" className="fs-icon-btn" onClick={() => setForgotOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "var(--color-text-muted)" }}>
              Enter your registered email or mobile number to view recovery instructions.
            </p>
            <form onSubmit={handleForgotSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                type="text"
                className="fs-input"
                placeholder="Email or mobile number"
                value={forgotInput}
                onChange={(e) => setForgotInput(e.target.value)}
                required
              />
              {forgotMsg && (
                <div className="fs-alert fs-alert-sandbox" style={{ fontSize: 13 }}>
                  {forgotMsg}
                </div>
              )}
              <button type="submit" className="fs-btn fs-btn-primary" disabled={forgotLoading}>
                {forgotLoading ? "Checking..." : "Send Recovery Info"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
