import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { ArrowLeft, Menu } from "lucide-react";
import { useEffect, useRef } from "react";
import { experiences, useBroadcast } from "@/components/sansad/DigitalParliament";
import "@/components/review/community.css";
import "@/components/sansad/sansad.css";
import "@/components/sansad/chamber.css";
import "./sansad-channel.css";
import "@/components/sansad/digital.css";

export const Route = createFileRoute("/sansad-live")({ component: Channel });
function Channel() {
  const broadcast = useBroadcast(true);
  const path = useLocation().pathname;
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [path]);
  if (!broadcast.data || broadcast.data.publicVisibility === "COMING_SOON") {
    return (
      <main className="channel-standby">
        <header className="standby-masthead">
          <span>
            <img src="/yds-logo.png" alt="" />
            Youth Democratic Summit
          </span>
          <Link to="/">
            <ArrowLeft size={16} aria-hidden="true" /> Back to summit
          </Link>
        </header>
        <section className="standby-announcement" aria-labelledby="standby-title">
          <p className="standby-wordmark">
            Sansad <i>Live</i>
          </p>
          <h1 id="standby-title">
            {broadcast.data ? (
              <>
                Coming <em>soon.</em>
              </>
            ) : broadcast.isError ? (
              "Connection interrupted"
            ) : (
              "Connecting…"
            )}
          </h1>
          {broadcast.data && (
            <p className="standby-note">Follow the proceedings here when the House convenes.</p>
          )}
          {broadcast.isError && !broadcast.data && (
            <button onClick={() => void broadcast.refetch()}>Retry connection</button>
          )}
        </section>
      </main>
    );
  }
  return (
    <div className="summit-shell chamber-page sansad-channel digital">
      <a className="summit-skip" href="#coverage">
        Skip to content
      </a>
      <header className="channel-bar">
        <details
          ref={menu}
          className="channel-menu"
          onKeyDown={(e) => {
            if (e.key === "Escape" && menu.current) {
              menu.current.open = false;
              menu.current.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label="Open navigation">
            <Menu size={22} />
          </summary>
          <nav aria-label="Parliament navigation">
            <Link to="/">Return to YDS</Link>
            {experiences.map((x) => (
              <Link key={x.to} to={x.to}>
                {x.name}
              </Link>
            ))}
            <Link to="/sansad-live/guide">Visitor guide</Link>
            <button className="min-h-11 text-left" type="button" disabled={broadcast.isFetching}
              onClick={() => void broadcast.refetch()}>{broadcast.isFetching ? 'Updating…' : 'Refresh proceedings'}</button>
          </nav>
        </details>
        <Link className="channel-brand" to="/sansad-live">
          <img src="/yds-logo.png" alt="" /> Sansad <i>Live</i>
        </Link>
        <nav className="digital-nav" aria-label="Digital parliament">
          {experiences.map((x) => (
            <Link key={x.to} to={x.to} activeProps={{ "aria-current": "page" }}>
              {x.short}
            </Link>
          ))}
          <Link to="/sansad-live/guide">Guide</Link>
        </nav>
      </header>
      <main id="coverage" key={path}>
        <Outlet />
      </main>
      <footer className="channel-footer">
        <Link to="/sansad-live">Digital Parliament</Link>
        <Link to="/">Return to Youth Democratic Summit</Link>
      </footer>
    </div>
  );
}
