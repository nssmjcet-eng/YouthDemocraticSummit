import { KineticText } from "@/components/review/KineticText";
import { usePublication } from "@/components/review/event-data";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import exterior from "@/assets/parliament-exterior.jpg";
import chamber from "@/assets/parliament-chamber.jpg";
import vestibule from "@/assets/parliament-vestibule.jpg";
import { HomeRoute } from "@/components/review/HomeRoute";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Youth Democratic Summit | NSS MJCET" },
      {
        name: "description",
        content:
          "Explore the Houses, parties and proceedings of the Youth Democratic Summit, a student parliamentary simulation by NSS MJCET.",
      },
    ],
  }),
  component: () => <HomeRoute entrance={<Journey />} />,
});

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const span = (value: number, start: number, end: number) => clamp((value - start) / (end - start));
const smooth = (value: number, start: number, end: number) => {
  const n = span(value, start, end);
  return n * n * (3 - 2 * n);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function Journey() {
  const publication = usePublication().data;
  const journey = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let lastProgress = -1;
    const update = () => {
      raf = 0;
      const section = journey.current;
      const layer = scene.current;
      if (!section || !layer) return;
      const travel = section.offsetHeight - layer.offsetHeight;
      const progress = travel > 0 ? clamp(-section.getBoundingClientRect().top / travel) : 1;
      if (progress === lastProgress) return;
      lastProgress = progress;
      const set = (key: string, value: string | number) =>
        layer.style.setProperty(key, String(value));
      layer.dataset["stage"] =
        progress < 0.27 ? "opening" : progress > 0.88 ? "arrival" : "doorway";
      const approach = smooth(progress, 0.04, 0.37);
      const exteriorOut = smooth(progress, 0.27, 0.42);
      const doorwayApproach = smooth(progress, 0.35, 0.51);
      const opening = smooth(progress, 0.51, 0.74);
      const crossing = smooth(progress, 0.72, 0.89);
      const interiorArrival = smooth(progress, 0.78, 0.96);
      set("--exterior-scale", mix(1, 3.55, approach).toFixed(3));
      set("--exterior-opacity", (1 - exteriorOut).toFixed(3));
      set("--entrance-opacity", smooth(progress, 0.27, 0.42) * (1 - smooth(progress, 0.78, 0.94)));
      set("--entrance-scale", mix(1, 1.24, doorwayApproach) * mix(1, 4.25, crossing));
      set("--door-angle", `${(112 * opening).toFixed(2)}deg`);
      set("--door-shade", (opening * 0.28).toFixed(3));
      set("--vestibule-scale", mix(1, 1.85, crossing).toFixed(3));
      set("--vestibule-opacity", (smooth(progress, 0.51, 0.64) * (1 - interiorArrival)).toFixed(3));
      set("--chamber-scale", mix(1.1, 1, interiorArrival).toFixed(3));
      set("--chamber-opacity", interiorArrival.toFixed(3));
      set("--intro-opacity", (1 - smooth(progress, 0.1, 0.27)).toFixed(3));
      set(
        "--entrance-copy-opacity",
        (smooth(progress, 0.43, 0.5) * (1 - smooth(progress, 0.55, 0.64))).toFixed(3),
      );
      set("--arrival-opacity", smooth(progress, 0.89, 0.98).toFixed(3));
      set("--light-opacity", (opening * (1 - crossing) * 0.1).toFixed(3));
      set("--journey-progress", `${(progress * 100).toFixed(1)}%`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // Keep the entrance dormant while reading later sections of the homepage.
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) window.addEventListener("scroll", onScroll, { passive: true });
      else window.removeEventListener("scroll", onScroll);
      onScroll();
    });
    if (journey.current) visibility.observe(journey.current);
    update();
    window.addEventListener("resize", onScroll);
    return () => {
      visibility.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section className="journey" ref={journey} aria-label="Enter the Youth Democratic Summit">
      <div className="scene" ref={scene}>
        <div className="chamber-layer">
          <img
            src={chamber}
            alt="Illustrative parliamentary chamber with tiered seating and central dais"
            width={1920}
            height={1088}
            loading="lazy"
          />
        </div>
        <div className="vestibule-layer">
          <img src={vestibule} alt="" width={1280} height={1536} loading="lazy" />
        </div>
        <div className="entrance-layer" aria-hidden="true">
          <div className="doorway-depth">
            <img src={vestibule} alt="" width={1280} height={1536} loading="lazy" />
          </div>
          <div className="doors">
            <div className="door-half door-left" />
            <div className="door-half door-right" />
          </div>
          <div className="threshold-light" />
        </div>
        <div className="exterior-layer">
          <img
            src={exterior}
            alt="Parliament of India seen from a long ceremonial approach"
            width={1920}
            height={1088}
            fetchPriority="high"
          />
        </div>
        <div className="intro-copy">
          <img className="intro-emblem" src="/yds-logo.png" width="455" height="466" alt="" />
          <span className="eyebrow light-eyebrow">NSS MJCET · Hyderabad</span>
          <h1>
            <KineticText>Youth Democratic</KineticText>
            <br />
            <em>
              <KineticText>Summit.</KineticText>
            </em>
          </h1>
          {publication?.resultsReleased ? (
            <p>
              <Link className="hero-publication-link" to="/results">
                {publication.resultStage === "shortlist"
                  ? "Shortlist and waitlist published"
                  : "Finalist list published"}{" "}
                · View teams
              </Link>
            </p>
          ) : (
            <p>Three days. Two Houses. One student parliament.</p>
          )}
          <span className="scroll-cue">
            SCROLL TO ENTER <ArrowDown size={17} strokeWidth={1.5} />
          </span>
        </div>
        <div className="entrance-copy" aria-hidden="true">
          <span className="eyebrow light-eyebrow">THE ENTRANCE</span>
          <p>
            Every voice begins
            <br />
            with a first step.
          </p>
          <span className="scroll-cue">
            SCROLL TO ENTER <ArrowDown size={17} strokeWidth={1.5} />
          </span>
        </div>
        <div className="arrival-copy">
          <span className="eyebrow light-eyebrow">WELCOME INSIDE</span>
          <h2>
            Enter the parliament.
            <br />
            <em>Find your voice.</em>
          </h2>
          <a href="#chamber" className="arrival-link">
            DISCOVER THE SUMMIT <ArrowRight size={17} />
          </a>
        </div>
        <div className="journey-counter" aria-hidden="true">
          <span>01</span>
          <span className="counter-track">
            <i />
          </span>
          <span>06</span>
        </div>
      </div>
    </section>
  );
}
