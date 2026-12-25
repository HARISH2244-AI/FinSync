import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useAuth } from "../context/AuthContext";
import FinSyncLogo from "../components/FinSyncLogo";
import "./Splash.css";

function Splash() {
  const navigate = useNavigate();
  const { token, loading } = useAuth();
  const wrapRef = useRef(null);

  useEffect(() => {
    if (wrapRef.current) {
      gsap.fromTo(
        wrapRef.current.children,
        { opacity: 0, y: 18, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.1, ease: "power3.out" }
      );
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      navigate(token ? "/dashboard" : "/login", { replace: true });
    }, 1150);
    return () => clearTimeout(timer);
  }, [loading, token, navigate]);

  return (
    <div className="splash-page">
      <div className="splash-inner" ref={wrapRef}>
        <FinSyncLogo size={64} showText={false} light />
        <h1 className="splash-title">
          Fin<span>Sync</span>
        </h1>
        <p className="splash-tagline">Modern Digital Payments &bull; Smart Personal Finance</p>
        <div className="splash-loader"><span /></div>
      </div>
    </div>
  );
}

export default Splash;
