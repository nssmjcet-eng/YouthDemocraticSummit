import { ChamberEntrance } from "./ChamberEntrance";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { getSansadLivePublic } from "@/functions/sansad";
export const experiences = [
  {
    short: "Chamber",
    name: "Parliamentary Chamber",
    to: "/sansad-live/chamber",
    detail: "Explore the emblems of all 25 parties and find the members seated in each House.",
  },
  {
    short: "Proceedings",
    name: "Live Proceedings",
    to: "/sansad-live/proceedings",
    detail: "Follow the Chair, the recognised speaker and the business on the floor.",
  },
  {
    short: "Results",
    name: "Official Results",
    to: "/sansad-live/results",
    detail: "Read the declared tally and the outcome of each parliamentary division.",
  },
] as const;
export function useBroadcast(poll = false) {
  return useQuery({
    queryKey: ["sansad-live-public"],
    queryFn: () => getSansadLivePublic(),
    // The route owns one timer. Nested views subscribe to the same query.
    staleTime: 20_000,
    refetchInterval: (query) => !poll ? false :
      query.state.data?.publicVisibility === "LIVE" ? 30_000 : 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}
export function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="dp-heading">
      <Link to="/sansad-live">Sansad Live / Digital Parliament</Link>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </header>
  );
}
export function FeedState({
  query,
  children,
}: {
  query: ReturnType<typeof useBroadcast>;
  children: ReactNode;
}) {
  if (query.isError)
    return (
      <section className="dp-notice" role="alert">
        <h2>Connection interrupted</h2>
        <button onClick={() => void query.refetch()}>Reconnect</button>
      </section>
    );
  if (!query.data)
    return (
      <p className="dp-notice" role="status">
        Connecting to the parliamentary record…
      </p>
    );
  if (!query.data.published)
    return (
      <section className="dp-notice">
        <small>PUBLIC COVERAGE</small>
        <h2>
          {query.data.publicVisibility === "SUSPENDED"
            ? "Coverage paused"
            : "The House is yet to convene"}
        </h2>
        <p>{query.data.message}</p>
        <Link to="/structure">View programme ↗</Link>
      </section>
    );
  return <>{children}</>;
}
import { eventRange } from "@/config/official-event";
import { useEvent } from "@/components/review/event-data";
export function Entrance() {
  const event = useEvent();
  const query = useBroadcast();
  const [active, setActive] = useState(0);
  const item = experiences[active]!;
  return (
    <>
      <header className="dp-hero">
        <div className="dp-hero-copy">
          <p className="dp-kicker">
            Youth Democratic Summit · {event.record.revisedDates || eventRange(event.info)}
          </p>
          <h1>
            Sansad <i>Live.</i>
          </h1>
          <p>Democracy in Motion.</p>
          <strong>Every Voice. Every Motion. Every Decision.</strong>
          <p className="dp-intro">
            Experience parliamentary democracy beyond the debate. Follow legislative developments,
            recognised members, electronic divisions and official decisions as the Youth Democratic
            Summit unfolds.
          </p>
          <a href="#experience">Explore the House ↓</a>
        </div>
        <ChamberEntrance />
        <div className="dp-status">
          {query.isError
            ? "Feed unavailable"
            : query.data?.publicVisibility?.replaceAll("_", " ") || "Connecting"}
        </div>
      </header>
      <dl className="dp-facts">
        {[
          ["125", "Members"],
          ["75", "Lok Sabha seats"],
          ["50", "Rajya Sabha seats"],
          ["4", "Parliamentary blocs"],
          ["2", "Houses"],
        ].map(([n, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <section className="dp-selector" id="experience">
        <div className="dp-preview">
          <span className="dp-kicker">Explore the Parliament</span>
          <div key={active}>
            <h2>{item.name}</h2>
            <p>{item.detail}</p>
            <Link to={item.to}>Enter {item.short} ↗</Link>
          </div>
        </div>
        <nav aria-label="Select an experience">
          {experiences.map((x, i) => (
            <Link
              to={x.to}
              key={x.to}
              data-current={active === i}
              onFocus={() => setActive(i)}
              onPointerEnter={() => setActive(i)}
            >
              <span>{x.name}</span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </nav>
      </section>
    </>
  );
}
