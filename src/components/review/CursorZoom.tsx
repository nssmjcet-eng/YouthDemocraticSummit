import { useEffect, useRef, useState, type ReactNode } from "react";

export function CursorZoom({
  children,
  className = "",
  zoomIntensity = 0.024, // Subtle cinematic depth zoom out
}: {
  children: ReactNode;
  className?: string;
  zoomIntensity?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMoving, setIsMoving] = useState(false);
  const moveTimer = useRef<number | null>(null);

  useEffect(() => {
    let currentScale = 1.0;
    let targetScale = 1.0;
    let rafId: number;

    const onPointerMove = () => {
      targetScale = 1.0 - zoomIntensity; // Zooms out when cursor moves!
      setIsMoving(true);

      if (moveTimer.current) clearTimeout(moveTimer.current);
      moveTimer.current = window.setTimeout(() => {
        targetScale = 1.0; // Restores to normal when cursor stops moving
        setIsMoving(false);
      }, 350);
    };

    const onMouseLeave = () => {
      targetScale = 1.0;
      setIsMoving(false);
    };

    window.addEventListener("mousemove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);

    const updateScale = () => {
      currentScale += (targetScale - currentScale) * 0.08;
      const el = containerRef.current;
      if (el) {
        el.style.transform = `scale(${currentScale.toFixed(4)})`;
      }
      rafId = requestAnimationFrame(updateScale);
    };

    rafId = requestAnimationFrame(updateScale);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onPointerMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      if (moveTimer.current) clearTimeout(moveTimer.current);
    };
  }, [zoomIntensity]);

  return (
    <div
      ref={containerRef}
      className={`cursor-zoom-container ${isMoving ? "is-zoomed-out" : ""} ${className}`}
      style={{
        transformOrigin: "center center",
        transition: "box-shadow 0.3s ease",
        willChange: "transform",
      }}
    >
      {children}
    </div>
  );
}
