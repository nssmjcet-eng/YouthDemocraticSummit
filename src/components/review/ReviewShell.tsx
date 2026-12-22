import { EventCompletedNotice } from "./EventCompletedNotice";
import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useEvent, usePublication } from "./event-data";
import { SummitFooter } from "./SummitFooter";
import { YDS_CONFIG } from "@/config/yds";

import "./summit-directory.css";
import "./review.css";
import "./motion.css";
import "./edition.css";
import "./public-pages.css";

export { SummitFooter };

const directorySections = [
  {
    title: "The summit",
    links: [
      ["/", "Home"],
      ["/sansad-live", "Sansad Live"],
      ["/structure", "Programme"],
      ["/parties", "Parties & Houses"],
      ["/register", "Registration"],
      ["/results", "Results & allocations"],
      ["/code-of-conduct", "Code of Conduct"],
    ],
  },
  {
    title: "People",
    links: [
      ["/organisers", "Organisers"],
      ["/sponsors", "Sponsors"],
    ],
  },
] as const;

export function SummitHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const path = useRouterState({ select: (state) => state.location.href });
  const currentPath = useRouterState({ select: (state) => state.location.pathname });
  const event = useEvent();
  const released = usePublication().data?.resultsReleased;

  useEffect(() => {
    dialog.current?.close();
  }, [path]);
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);
  function openDirectory() {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setMenuOpen(true);
  }
  return (
    <>
      <header className="summit-header">
        <div className="summit-width summit-header-inner">
          <div className="summit-header-left">
            <button
              type="button"
              className={`summit-burger-btn ${menuOpen ? "is-open" : ""}`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="summit-directory"
              aria-haspopup="dialog"
              onClick={openDirectory}
            >
              <span className="burger-icon" aria-hidden="true">
                <span className="burger-line line-1" />
                <span className="burger-line line-2" />
                <span className="burger-line line-3" />
              </span>
              <span className="burger-label">{menuOpen ? "CLOSE" : "MENU"}</span>
            </button>
          </div>
          <div className="summit-header-center">
            <Link to="/" className="summit-wordmark" aria-label="Youth Democratic Summit homepage">
              <img src="/yds-logo.png" width="455" height="466" className="summit-emblem" alt="" />
              <div className="summit-wordmark-sub">
                <small className="sub-main">YOUTH PARLIAMENT</small>
                <small className="sub-inst">BY NSS MJCET</small>
              </div>
            </Link>
          </div>
          <div className="summit-header-right">
            <Link
              to="/sansad-live"
              className="summit-header-link"
              activeProps={{ className: "is-active" }}
            >
              Sansad Live
            </Link>
            <Link
              to="/structure"
              className="summit-header-link"
              activeProps={{ className: "is-active" }}
            >
              Programme
            </Link>
            <Link
              to="/parties"
              className="summit-header-link"
              activeProps={{ className: "is-active" }}
            >
              Parties
            </Link>
            <Link
              to="/organisers"
              className="summit-header-link"
              activeProps={{ className: "is-active" }}
            >
              Organisers
            </Link>
            <Link
              to="/sponsors"
              className="summit-header-link"
              activeProps={{ className: "is-active" }}
            >
              Sponsors
            </Link>
            <Link className="summit-button summit-button-gold header-register-btn" to={released ? "/results" : "/register"}>
              {released ? "View results" : event.open ? "Register" : "Registration"}
            </Link>
          </div>
        </div>
      </header>

      <dialog
        ref={dialog}
        id="summit-directory"
        className="summit-directory"
        aria-labelledby="directory-title"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="directory-sheet">
          <header className="directory-masthead">
            <span className="directory-brand">YDS <i>2026</i></span>
            <button type="button" aria-label="Close menu" onClick={() => dialog.current?.close()}>
              Close <X size={17} />
            </button>
          </header>
          <div className="directory-body">
            <h2 id="directory-title" className="sr-only">
              Summit navigation
            </h2>
            <nav className="directory-columns" aria-label="Primary site navigation">
              {directorySections.map((group) => (
                <section key={group.title}>
                  <h3>{group.title}</h3>
                  {group.links.map(([to, label]) => (
                    <Link
                      key={to}
                      to={to}
                      aria-current={currentPath === to ? "page" : undefined}
                      onClick={() => dialog.current?.close()}
                    >
                      {label}
                    </Link>
                  ))}
                </section>
              ))}
            </nav>
          </div>
          <footer className="directory-contact"><Link className="directory-cta" to={released ? "/results" : "/register"}>{released ? "View results ↗" : event.open ? "Register now ↗" : "Registration ↗"}</Link>
            <a href="mailto:nssmjcet@mjcollege.ac.in">nssmjcet@mjcollege.ac.in</a>
            <div>
              <a href="https://www.nssmjcet.in/" target="_blank" rel="noreferrer">
                NSS MJCET
              </a>
              <a href={YDS_CONFIG.instagramUrl} target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a href="https://www.linkedin.com/company/nss-mjcet" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
              <a href={YDS_CONFIG.mediumUrl} target="_blank" rel="noreferrer">
                Medium
              </a>
            </div>
          </footer>
        </div>
      </dialog>
    </>
  );
}

export function ReviewShell({ children, name = "" }: { children: ReactNode; name?: string }) {
  return (
    <div className={`summit-shell ${name}`} id="site-top">
      <a href="#site-main" className="summit-skip">
        Skip to content
      </a>
      <SummitHeader />
      <main id="site-main" tabIndex={-1}>
        <EventCompletedNotice />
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
    <header className="summit-intro">
      <div className="summit-width">
        <div className="edition-line">
          <span className="summit-label">{label}</span>
        </div>
        <div className="edition-title">
          <h1>{title}</h1>
          <p className="summit-intro-description">{description}</p>
        </div>
        {children && <div style={{ marginTop: "1.5rem" }}>{children}</div>}
      </div>
    </header>
  );
}
