import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { X, Copy } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function ReceiveQrModal({ open, onClose }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canvasRef = useRef(null);

  const upiId = user?.upiId || `${(user?.email || "user").split("@")[0]}@finsync`;

  useEffect(() => {
    if (open && canvasRef.current) {
      const payload = JSON.stringify({
        merchant: user?.name || "FinSync User",
        upi: upiId,
        city: "FinSync Sandbox",
      });
      QRCode.toCanvas(canvasRef.current, payload, {
        width: 220,
        margin: 2,
        color: { dark: "#121735", light: "#FFFFFF" },
      });
    }
  }, [open, user, upiId]);

  if (!open) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(upiId);
    showToast("UPI ID copied!", "success");
  };

  return (
    <div className="fs-modal-backdrop" onClick={onClose}>
      <div className="fs-modal" style={{ maxWidth: 400, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
        <div className="fs-modal-header">
          <h3>Receive Money</h3>
          <button type="button" className="fs-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "var(--color-text-muted)" }}>
          Share your FinSync QR or UPI ID to receive sandbox transfers instantly
        </p>

        <div
          style={{
            display: "inline-flex",
            padding: 16,
            borderRadius: 20,
            background: "#FFFFFF",
            border: "2px solid var(--color-primary-light)",
            boxShadow: "0 10px 28px rgba(108,59,245,0.14)",
          }}
        >
          <canvas ref={canvasRef} />
        </div>

        <h4 style={{ margin: "16px 0 4px", fontSize: 17 }}>{user?.name}</h4>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 999,
            background: "var(--color-primary-light)",
            color: "var(--color-primary)",
            fontWeight: 600,
            fontSize: 13.5,
            marginTop: 4,
          }}
        >
          <span>{upiId}</span>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              border: "none",
              background: "transparent",
              color: "var(--color-primary)",
              cursor: "pointer",
              display: "flex",
            }}
          >
            <Copy size={15} />
          </button>
        </div>

        <div style={{ marginTop: 18 }}>
          <span className="fs-badge fs-badge-sandbox">Sandbox UPI Receive QR</span>
        </div>
      </div>
    </div>
  );
}

export default ReceiveQrModal;
