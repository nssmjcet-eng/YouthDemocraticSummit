import { useState, type ReactNode } from "react";

const SPECTRUM_COLORS = [
  "#f97316", // Ember Orange
  "#f59e0b", // Amber Gold
  "#eab308", // Warm Saffron
  "#ec4899", // Rose Pink
  "#a855f7", // Purple Glow
  "#38bdf8", // Electric Cyan
  "#10b981", // Emerald
];

interface KineticTextProps {
  children: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "span" | "p";
}

export function KineticText({ children, className = "", as = "span" }: KineticTextProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const Tag = as;

  const words = children.split(" ");
  let globalCharIdx = 0;

  return (
    <Tag className={`kinetic-text-wrap ${className}`}>
      {words.map((word, wIdx) => {
        const chars = word.split("");
        return (
          <span key={wIdx} className="kinetic-word" style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {chars.map((char) => {
              const currentIdx = globalCharIdx++;
              const isHovered = hoveredIdx === currentIdx;
              const color = SPECTRUM_COLORS[currentIdx % SPECTRUM_COLORS.length];

              return (
                <span
                  key={currentIdx}
                  className="kinetic-letter"
                  onMouseEnter={() => setHoveredIdx(currentIdx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    display: "inline-block",
                    transition: "color 0.18s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), text-shadow 0.2s ease",
                    color: isHovered ? color : "inherit",
                    transform: isHovered ? "translateY(-4px) scale(1.1)" : "none",
                    textShadow: isHovered ? `0 0 16px ${color}88` : "none",
                    cursor: "default",
                  }}
                >
                  {char}
                </span>
              );
            })}
            {wIdx < words.length - 1 && <span className="kinetic-space"> </span>}
          </span>
        );
      })}
    </Tag>
  );
}
