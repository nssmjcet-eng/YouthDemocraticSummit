import { EventCompletedNotice } from "./EventCompletedNotice";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { HomePayoff } from "./HomePayoff";
import { SummitFooter, SummitHeader } from "./ReviewShell";

import { usePublication, useEvent } from "./event-data";

const legacyRoutes = {
  parties: "/parties",
  results: "/results",
  sponsors: "/sponsors",
  organisers: "/organisers",
  developers: "/developers",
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
  const {data} = usePublication();
  const event = useEvent();
  const declared = data?.resultsReleased;
  const announcement = data?.resultStage==="shortlist"?"Shortlist and waitlist declared":"Final results declared";
  const hash = useRouterState({ select: (state) => state.location.hash });
  const navigate = useNavigate();
  const [skipped, setSkipped] = useState(false);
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
    }
  }, [hash, navigate]);

  return (
    <div className="summit-home" id="site-top">
      {declared && <Link className="declaration-ribbon" to="/results">{announcement} · View the roll ↗</Link>}
      {!skipped && entrance}
      <SummitHeader />
      <main id="site-main">
        <EventCompletedNotice />
        {!declared && event.open && <Link className="declaration-ribbon" to="/register">Team registration is open · Apply now ↗</Link>}
        <HomePayoff isSkipped={skipped} />
      </main>
      <SummitFooter />
    </div>
  );
}
