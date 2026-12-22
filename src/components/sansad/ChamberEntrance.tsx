import { Link } from "@tanstack/react-router";
import { useRef, type CSSProperties, type PointerEvent } from "react";

const benches = [15, 22, 26, 30, 32];
const axis = { x: 260, y: 235 };

function point(radius: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return { x: axis.x + radius * Math.cos(angle), y: axis.y - radius * Math.sin(angle) * 0.84 };
}

function arc(radius: number) {
  const left = point(radius, 180);
  const right = point(radius, 0);
  return `M ${left.x} ${left.y} A ${radius} ${radius * 0.84} 0 0 1 ${right.x} ${right.y}`;
}

export function ChamberEntrance() {
  const diagram = useRef<SVGSVGElement>(null);
  function tilt(event: PointerEvent<HTMLAnchorElement>) {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    diagram.current?.style.setProperty("--tilt-x", `${-y * 13}deg`);
    diagram.current?.style.setProperty("--tilt-y", `${x * 16}deg`);
  }
  function reset() {
    diagram.current?.style.removeProperty("--tilt-x");
    diagram.current?.style.removeProperty("--tilt-y");
  }
  return (
    <Link
      to="/sansad-live/chamber"
      className="dp-atlas"
      aria-label="Explore the parliamentary seating plan"
      onPointerMove={tilt}
      onPointerLeave={reset}
      onBlur={reset}
    >
      <svg ref={diagram} viewBox="0 0 520 285" aria-hidden="true">
        <g className="atlas-rules">
          {[66, 99, 130, 161, 192, 224, 239].map((radius, i) => (
            <path
              key={radius}
              d={arc(radius)}
              pathLength="1"
              style={{ "--delay": i * 85 + "ms" } as CSSProperties}
            />
          ))}
        </g>
        <g className="atlas-ticks">
          {Array.from({ length: 61 }, (_, i) => {
            const from = point(243, i * 3),
              to = point(i % 5 === 0 ? 251 : 246, i * 3);
            return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
          })}
        </g>
        {benches.map((count, row) => (
          <g key={row}>
            {Array.from({ length: count }, (_, i) => {
              const degrees = 176 - (i * 172) / (count - 1),
                p = point(82 + row * 31, degrees);
              return (
                <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${90 - degrees})`}>
                  <rect
                    className="atlas-seat"
                    x="-4.1"
                    y="-3"
                    width="8.2"
                    height="6"
                    rx="1"
                    style={
                      {
                        "--delay": 260 + row * 80 + i * 24 + "ms",
                        "--seat": row < 3 ? "#e9c794" : "#9dbaaa",
                      } as CSSProperties
                    }
                  />
                </g>
              );
            })}
          </g>
        ))}
        <g className="atlas-rostrum">
          <path d="M222 237a38 31 0 0 1 76 0z" fill="none" stroke="currentColor" />
          <image x="244" y="203" width="32" height="32" href="/yds-logo.png" />
        </g>
        <path className="atlas-baseline" d="M12 247H508" />
      </svg>
      <span className="atlas-caption">
        <span>Parliamentary seating plan</span>
        <span aria-hidden="true">↗</span>
      </span>
    </Link>
  );
}
