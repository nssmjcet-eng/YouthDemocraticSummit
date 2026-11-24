import { useState, useRef, type MouseEvent } from "react";

const SPECTRUM_COLORS = [
  "#ff6a14", // Datanyx Fiery Ember
  "#ffc870", // Datanyx Amber Gold
  "#ff914d", // Datanyx Warm Saffron
  "#ec4899", // Neon Rose
  "#38bdf8", // Electric Cyan
  "#a855f7", // Violet Glow
  "#10b981", // Emerald Shine
];

interface KineticTextProps {
  children: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "span" | "p";
}

function KineticWord({
  word,
  wordIndex,
}: {
  word: string;
  wordIndex: number;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const wordRef = useRef<HTMLSpanElement>(null);

  const activeColor = SPECTRUM_COLORS[wordIndex % SPECTRUM_COLORS.length];

  const handleMouseMove = (e: MouseEvent<HTMLSpanElement>) => {
    const el = wordRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    // Magnetic push/pull in response to cursor position
    setOffset({
      x: Math.max(-12, Math.min(12, x * 0.35)),
      y: Math.max(-14, Math.min(6, y * 0.4 - 8)),
    });
  };

  const handleMouseEnter = (e: MouseEvent<HTMLSpanElement>) => {
    setIsHovered(true);
    handleMouseMove(e);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <span
      ref={wordRef}
      className={`kinetic-word ${isHovered ? "is-word-hovered" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        display: "inline-block",
        position: "relative",
        whiteSpace: "nowrap",
        cursor: "pointer",
        color: isHovered ? activeColor : "inherit",
        transform: isHovered
          ? `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1.12)`
          : "translate3d(0, 0, 0) scale(1)",
        textShadow: isHovered
          ? `0 0 20px ${activeColor}bb, 0 0 40px ${activeColor}55`
          : "none",
        transition: isHovered
          ? "transform 0.12s cubic-bezier(0.16, 1, 0.3, 1), color 0.18s ease, text-shadow 0.2s ease"
          : "transform 0.48s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.35s ease, text-shadow 0.35s ease",
        willChange: "transform, color, text-shadow",
      }}
    >
      {word.split("").map((char, cIdx) => (
        <span
          key={cIdx}
          className="kinetic-letter"
          style={{
            display: "inline-block",
            transition: "transform 0.2s ease",
            transform: isHovered ? `translateY(${Math.sin((cIdx + wordIndex) * 0.8) * -3}px)` : "none",
          }}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

export function KineticText({ children, className = "", as = "span" }: KineticTextProps) {
  const Tag = as;
  const words = children.split(" ");

  return (
    <Tag className={`kinetic-text-wrap ${className}`}>
      {words.map((word, wIdx) => (
        <span key={wIdx} className="kinetic-word-wrap" style={{ display: "inline-block" }}>
          <KineticWord word={word} wordIndex={wIdx} />
          {wIdx < words.length - 1 && (
            <span className="kinetic-space" style={{ display: "inline-block", width: "0.28em" }}>
              {" "}
            </span>
          )}
        </span>
      ))}
    </Tag>
  );
}
