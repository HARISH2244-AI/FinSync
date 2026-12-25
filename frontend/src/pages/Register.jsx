import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import FinSyncLogo from "../components/FinSyncLogo";
import MagneticButton from "../components/MagneticButton";
import "./Auth.css";

function getStrength(pw) {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  return score;
}

function Register() {
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobileNumber: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const strength = getStrength(form.password);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthClass = ["", "weak", "fair", "good", "strong"][strength];

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    const digits = form.mobileNumber.replace(/\D/g, "");
    if (digits.length !== 10) {
      errs.mobileNumber = "Enter a valid 10-digit mobile number.";
    }
    if (form.password.length < 6) {
      errs.password = "Password must be at least 6 characters.";
    }
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const digits = form.mobileNumber.replace(/\D/g, "").slice(-10);
      await register(form.name.trim(), form.email.trim(), digits, form.password);
      showToast("Account created! Welcome to FinSync.", "success");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: "" }));
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <FinSyncLogo size={42} light />

        <div className="auth-hero-body">
          <span className="auth-hero-eyebrow">
            <CheckCircle2 size={14} /> Free Sandbox Account
          </span>
          <h2>
            Start syncing your <span>money</span> in seconds.
          </h2>
          <p>
            Get your personalized FinSync UPI handle, digital wallet, linked sandbox bank accounts, group bill splitting, and automated spending insights.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              "Instant personal @finsync UPI handle created automatically",
              "Record A-to-B sandbox bank transfers with full PDF receipts",
              "Create dinner or trip groups with equal & custom bill splits",
              "Real-time notifications and monthly expense analytics",
            ].map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: "rgba(255,255,255,0.88)" }}>
                <CheckCircle2 size={18} color="#A78BFA" style={{ flexShrink: 0 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-hero-footer">
          <ShieldCheck size={15} />
          <span>Encrypted passwords with BCrypt &amp; stateless JWT sessions.</span>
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

          <h1>Create account</h1>
          <p className="auth-subtitle">Join FinSync to manage payments effortlessly</p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="fs-field">
              <label className="fs-label">Full Name</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><User size={17} /></span>
                <input
                  type="text"
                  className="fs-input"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={setField("name")}
                />
              </div>
              {fieldErrors.name && <span className="auth-field-error">{fieldErrors.name}</span>}
            </div>

            <div className="fs-field">
              <label className="fs-label">Email Address</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Mail size={17} /></span>
                <input
                  type="email"
                  className="fs-input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={setField("email")}
                />
              </div>
              {fieldErrors.email && <span className="auth-field-error">{fieldErrors.email}</span>}
            </div>

            <div className="fs-field">
              <label className="fs-label">Mobile Number</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Phone size={17} /></span>
                <input
                  type="tel"
                  className="fs-input"
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  value={form.mobileNumber}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setForm((prev) => ({ ...prev, mobileNumber: digits }));
                    setFieldErrors((prev) => ({ ...prev, mobileNumber: "" }));
                  }}
                />
              </div>
              {fieldErrors.mobileNumber && <span className="auth-field-error">{fieldErrors.mobileNumber}</span>}
            </div>

            <div className="fs-field">
              <label className="fs-label">Password</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Lock size={17} /></span>
                <input
                  type={showPassword ? "text" : "password"}
                  className="fs-input"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={setField("password")}
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((s) => !s)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {form.password && (
                <>
                  <div className="strength-bar">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={`strength-seg ${n <= strength ? strengthClass : ""}`}
                      />
                    ))}
                  </div>
                  <span style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                    Strength: {strengthLabel}
                  </span>
                </>
              )}
              {fieldErrors.password && <span className="auth-field-error">{fieldErrors.password}</span>}
            </div>

            <div className="fs-field">
              <label className="fs-label">Confirm Password</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Lock size={17} /></span>
                <input
                  type={showConfirm ? "text" : "password"}
                  className="fs-input"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={setField("confirmPassword")}
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowConfirm((s) => !s)}
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <span className="auth-field-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            {error && <p className="auth-error">{error}</p>}

            <MagneticButton type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting ? "Creating account..." : "Create Account"}
            </MagneticButton>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login" data-cursor-hover>Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Register;
