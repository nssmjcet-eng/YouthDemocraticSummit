import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { YDS_CONFIG } from "@/config/yds";

const sittings = [
  {
    day: "Day one",
    name: "Formation",
    title: "Constitute the House.",
    count: YDS_CONFIG.totalMPs,
    session: "formation",
    text: "Five delegates from each of the 25 parties take the oath and form a government and an opposition. Entry is free. Delegations are selected through blind review.",
  },
  {
    day: "Day two",
    name: "Lok Sabha",
    title: "Debate the bill.",
    count: YDS_CONFIG.lokSabhaSeats,
    session: "lok-sabha",
    text: "Three delegates from each party take their seats in the lower House. They question ministers, debate the Artificial Intelligence Regulation, National Security and Digital Sovereignty Bill and vote on its clauses.",
  },
  {
    day: "Day three",
    name: "Rajya Sabha",
    title: "Review the text.",
    count: YDS_CONFIG.rajyaSabhaSeats,
    session: "rajya-sabha",
    text: "Two delegates from each party scrutinise the text passed by the Lok Sabha. Agreement completes its passage. A qualifying deadlock can bring both Houses together.",
  },
] as const;

// Scale the two seating sectors to the published three-to-two allocation.
const seats = [3, 4, 5, 6, 7].flatMap((benches, row) => {
  const total = benches * YDS_CONFIG.teamSize;
  const radius = 19 + row * 6.8;
  return Array.from({ length: total }, (_, index) => {
    const angle = Math.PI * (0.02 + (0.96 * (index + 0.5)) / total);
    return {
      house: index < benches * YDS_CONFIG.lsPerTeam ? "lok" : "rajya",
      style: {
        left: (50 - Math.cos(angle) * radius).toFixed(3) + "%",
        top: (94 - Math.sin(angle) * radius * 1.85).toFixed(3) + "%",
        "--seat-angle": ((angle * 180) / Math.PI - 90).toFixed(2) + "deg",
        "--delay": row * 27 + index * 5 + "ms",
      } as CSSProperties,
    };
  });
});

export function SittingSequence({
  primaryHeading,
  dates,
  venue,
}: {
  primaryHeading: boolean;
  dates: string;
  venue: string;
}) {
  const section = useRef<HTMLElement>(null);
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [entered, setEntered] = useState(false);
  const Heading = primaryHeading ? "h1" : "h2";
  const current = sittings[active] ?? sittings[0];
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    let frame = 0;
    let visible = false;
    const measure = () => {
      frame = 0;
      if (window.matchMedia("(max-width:739px)").matches) return;
      const line = window.innerHeight * 0.55;
      let next = 0;
      chapters.current.forEach((chapter, i) => {
        if (chapter && chapter.getBoundingClientRect().top <= line) next = i;
      });
      setActive(next);
    };
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(measure);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        setEntered(true);
        schedule();
      }
    });
    observer.observe(node);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return (
    <section
      className="sitting-sequence"
      ref={section}
      id="schedule"
      tabIndex={-1}
      aria-labelledby="sitting-title"
    >
      <div className="summit-width">
        <div className="programme-dateline">
          <span>Youth Democratic Summit</span>
          <span>{dates}</span>
        </div>
        <header className="sitting-intro">
          <Heading id="sitting-title">
            Three days in <em>Parliament.</em>
          </Heading>
          <p>
            {venue}
            <br /> One bill before two Houses.
          </p>
        </header>
        <div className="sitting-layout" id="houses-journey">
          <figure className="seating-plate" data-stage={current.session} data-entered={entered}>
            <figcaption>
              <span className="folio-label">Delegates on the floor</span>
              <span>
                {current.name}
                <span className="sr-only"> · {current.count} delegates</span>
              </span>
            </figcaption>
            <div className="seating-diagram" aria-hidden="true">
              <div className="seating-arch" />
              {seats.map((seat, i) => (
                <i key={i} className="diagram-seat" data-house={seat.house} style={seat.style} />
              ))}
              <b className="seat-total" key={current.count}>
                {current.count}
              </b>
            </div>
            <div className="seating-legend">
              <span>
                <i />
                Lok Sabha · {YDS_CONFIG.lokSabhaSeats}
              </span>
              <span>
                <i />
                Rajya Sabha · {YDS_CONFIG.rajyaSabhaSeats}
              </span>
            </div>
            <nav className="sitting-bookmarks" aria-label="Jump to a sitting">
              {sittings.map((item, i) => (
                <a
                  href={`#sitting-${item.session}`}
                  key={item.session}
                  onClick={event => {
                    if (window.matchMedia("(max-width:739px)").matches) {
                      event.preventDefault();
                      setActive(i);
                    }
                  }}
                  aria-current={i === active ? "step" : undefined}
                >
                  {item.day}
                </a>
              ))}
            </nav>
          </figure>
          <div className="sitting-chapters">
            {sittings.map((item, i) => (
              <article
                id={`sitting-${item.session}`}
                key={item.session}
                ref={(el) => {
                  chapters.current[i] = el;
                }}
                data-current={i === active}
              >
                <p className="chapter-meta">
                  {item.day} <span /> {item.name}
                </p>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <Link to="/structure" hash={item.session}>
                  Read the session order <ArrowUpRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
