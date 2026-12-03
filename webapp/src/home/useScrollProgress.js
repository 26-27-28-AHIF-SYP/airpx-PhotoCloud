import { useEffect, useRef } from "react";

export default function useScrollProgress(sectionRef) {
  const progress = useRef(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const section = sectionRef.current;
        if (!section) return;
        const rect = section.getBoundingClientRect();
        const sectionTop = rect.top + window.scrollY;
        const travelDistance = rect.height - window.innerHeight;
        progress.current = Math.max(0, Math.min(1, (window.scrollY - sectionTop) / travelDistance));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [sectionRef]);
  return progress;
}
