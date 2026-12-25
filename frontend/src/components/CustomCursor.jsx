import { useEffect, useRef } from "react";
import gsap from "gsap";
import "./CustomCursor.css";

function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFinePointer || prefersReduced) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    document.body.classList.add("custom-cursor-active");

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3.out" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3.out" });
    const ringX = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3.out" });
    const ringY = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3.out" });

    const handleMove = (e) => {
      dot.style.opacity = "1";
      ring.style.opacity = "1";
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    };

    const handleOver = (e) => {
      const target = e.target.closest("a, button, [data-cursor-hover], select, input[type='checkbox']");
      if (target) {
        gsap.to(ring, { scale: 1.8, borderColor: "#8B5CF6", backgroundColor: "rgba(108,59,245,0.1)", duration: 0.22 });
        gsap.to(dot, { scale: 0.3, duration: 0.22 });
      }
    };

    const handleOut = (e) => {
      const target = e.target.closest("a, button, [data-cursor-hover], select, input[type='checkbox']");
      if (target) {
        gsap.to(ring, { scale: 1, borderColor: "#6C3BF5", backgroundColor: "rgba(108,59,245,0)", duration: 0.22 });
        gsap.to(dot, { scale: 1, duration: 0.22 });
      }
    };

    const handleDown = () => gsap.to(ring, { scale: 1.3, duration: 0.12 });
    const handleUp = () => gsap.to(ring, { scale: 1, duration: 0.2 });

    const handleLeaveDoc = () => {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    };

    window.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseover", handleOver);
    document.addEventListener("mouseout", handleOut);
    document.addEventListener("mousedown", handleDown);
    document.addEventListener("mouseup", handleUp);
    document.addEventListener("mouseleave", handleLeaveDoc);

    return () => {
      document.body.classList.remove("custom-cursor-active");
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseover", handleOver);
      document.removeEventListener("mouseout", handleOut);
      document.removeEventListener("mousedown", handleDown);
      document.removeEventListener("mouseup", handleUp);
      document.removeEventListener("mouseleave", handleLeaveDoc);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" />
      <div ref={dotRef} className="cursor-dot" />
    </>
  );
}

export default CustomCursor;
