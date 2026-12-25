import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import FinSyncLogo from "../components/FinSyncLogo";
import "./Splash.css";

function LoadingScreen() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => navigate("/dashboard", { replace: true }), 900);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="splash-page">
      <div className="splash-inner">
        <FinSyncLogo size={54} showText={false} light />
        <p className="splash-tagline" style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>
          Preparing your FinSync dashboard...
        </p>
        <div className="splash-loader"><span /></div>
      </div>
    </div>
  );
}

export default LoadingScreen;
