import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useEvent } from "./event-data";
import { DatanyxParticleFooter } from "./DatanyxParticleFooter";
import { CustomCursor } from "./CustomCursor";
import "./review.css";
import "./motion.css";

const nav = [
  ["/parties", "Parties"],
  ["/structure", "Structure"],
  ["/results", "Results"],
  ["/organisers", "Organisers"],
  ["/gallery", "Gallery"],
  ["/sponsors", "Sponsors"],
  ["/developers", "Developers"],
] as const;

export function SummitHeader() {
  const [openOn, setOpenOn] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const path = useRouterState({ select: (state) => state.location.href });
  const event = useEvent();
  const open = openOn === path;

  return (
    <header
      className="summit-header"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpenOn(null);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="summit-width summit-header-inner">
        <Link to="/" className="summit-wordmark" aria-label="Youth Democratic Summit homepage">
          <span>
            YDS<span className="summit-brand-dot">.</span>
          </span>
          <small>BY NSS MJCET</small>
        </Link>
        <button
          ref={menuButton}
          type="button"
          className="summit-menu"
          aria-expanded={open}
          aria-controls="summit-nav"
          onClick={() => setOpenOn(open ? null : path)}
        >
          {open ? <X size={20} /> : <Menu size={20} />} {open ? "Close" : "Menu"}
        </button>
        <nav id="summit-nav" aria-label="Main navigation" data-open={open}>
          {nav.map(([to, label]) => (
            <Link key={to} to={to} activeProps={{ className: "current" }}>
              {label}
            </Link>
          ))}
          <Link className="summit-button summit-button-gold" to="/register">
            {event.open ? "Register your team" : "Registration"}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SummitFooter() {
  return <DatanyxParticleFooter />;
}

export function ReviewShell({ children, name = "" }: { children: ReactNode; name?: string }) {
  return (
    <div className={`summit-shell ${name}`} id="site-top">
      <CustomCursor />
      <a href="#site-main" className="summit-skip">
        Skip to content
      </a>
      <SummitHeader />
      <main id="site-main" tabIndex={-1}>
        {children}
      </main>
      <SummitFooter />
    </div>
  );
}

export function PageIntro({
  label,
  title,
  description,
  children,
}: {
  label: string;
  title: ReactNode;
  description: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="summit-intro">
      <div className="summit-width">
        <p className="summit-label">{label}</p>
        <h1>{title}</h1>
        <p className="summit-intro-description">{description}</p>
        {children}
      </div>
    </section>
  );
}
