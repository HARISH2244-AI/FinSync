import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

function PageHeader({ title, subtitle, backTo, right }) {
  const navigate = useNavigate();

  return (
    <div className="fs-page-header">
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        {backTo && (
          <button
            type="button"
            className="fs-icon-btn"
            onClick={() => (backTo === -1 ? navigate(-1) : navigate(backTo))}
            aria-label="Go back"
            data-cursor-hover
          >
            <ArrowLeft size={18} />
          </button>
        )}
        <div>
          <h1 className="fs-page-title">{title}</h1>
          {subtitle && <p className="fs-page-subtitle">{subtitle}</p>}
        </div>
      </div>
      {right && <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>{right}</div>}
    </div>
  );
}

export default PageHeader;
