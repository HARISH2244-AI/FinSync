function FinSyncLogo({ size = 34, showText = true, light = false }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          background: "linear-gradient(135deg, #7C4DFF 0%, #5B32E6 60%, #3B1D9B 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 6px 18px rgba(108, 59, 245, 0.38)",
          flexShrink: 0,
        }}
      >
        <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5C5 8.91 7.91 6 11.5 6H19" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 3L19.5 6L16 9" stroke="#C4B5FD" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 11.5C19 15.09 16.09 18 12.5 18H5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 15L4.5 18L8 21" stroke="#C4B5FD" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {showText && (
        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.05 }}>
          <span
            className="font-display"
            style={{
              fontSize: Math.max(16, size * 0.55),
              fontWeight: 800,
              color: light ? "#FFFFFF" : "var(--color-text)",
              letterSpacing: "-0.03em",
            }}
          >
            Fin<span style={{ color: light ? "#C4B5FD" : "var(--color-primary)" }}>Sync</span>
          </span>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: light ? "rgba(255,255,255,0.6)" : "var(--color-text-muted)",
              marginTop: 2,
            }}
          >
            Pay &bull; Sync &bull; Split
          </span>
        </div>
      )}
    </div>
  );
}

export default FinSyncLogo;
