import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HomePayoff } from "./HomePayoff";
import { SummitFooter, SummitHeader } from "./ReviewShell";
import { CustomCursor } from "./CustomCursor";

const legacyRoutes = {
  parties: "/parties",
  results: "/results",
  sponsors: "/sponsors",
  organisers: "/organisers",
  developers: "/developers",
  gallery: "/gallery",
  register: "/register",
} as const;
const structureAnchors: Record<string, string> = {
  journey: "days",
  structure: "days",
  "lok-sabha": "lok-sabha",
  "legislative-journey": "bill",
  "the-house": "days",
  experience: "days",
};

export function HomeRoute({ entrance }: { entrance: ReactNode }) {
  const hash = useRouterState({ select: (state) => state.location.hash });
  const navigate = useNavigate();
  const [skipped, setSkipped] = useState(false);
  const [inside, setInside] = useState(false);
  const entranceRef = useRef<HTMLDivElement>(null);
  const focusChamber = useRef(false);

  useEffect(() => {
    if (hash && hash !== "top") setSkipped(true);
    if (hash && Object.hasOwn(legacyRoutes, hash)) {
      void navigate({ to: legacyRoutes[hash as keyof typeof legacyRoutes], replace: true });
    } else if (structureAnchors[hash]) {
      void navigate({ to: "/structure", hash: structureAnchors[hash], replace: true });
    } else if (hash && hash !== "top") {
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView({ behavior: "instant" }),
      );
    } else {
      try {
        if (sessionStorage.getItem("yds-entered") === "1") setSkipped(true);
      } catch {
        /* optional session preference */
      }
    }
  }, [hash, navigate]);

  useEffect(() => {
    const node = entranceRef.current;
    if (!node || skipped) return;
    const observer = new IntersectionObserver(([entry]) =>
      setInside(entry?.isIntersecting === false),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [skipped]);

  useEffect(() => {
    if (skipped && focusChamber.current) {
      focusChamber.current = false;
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("chamber-title")?.focus({ preventScroll: true });
    }
  }, [skipped]);

  function rememberEntrance() {
    try {
      sessionStorage.setItem("yds-entered", "1");
    } catch {
      /* optional session preference */
    }
  }

  return (
    <div className="summit-home" id="site-top">
      <CustomCursor />
      {!skipped && (
        <>
          <div className="summit-entry-actions" hidden={inside}>
            <button
              type="button"
              onClick={() => {
                rememberEntrance();
                focusChamber.current = true;
                setSkipped(true);
              }}
            >
              Skip entrance
            </button>
            <Link to="/register" onClick={rememberEntrance}>
              Registration
            </Link>
          </div>
          <div ref={entranceRef}>{entrance}</div>
        </>
      )}
      <SummitHeader />
      <main id="site-main">
        <HomePayoff isSkipped={skipped} />
      </main>
      <SummitFooter />
    </div>
  );
}
