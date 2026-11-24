import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Instagram, Linkedin, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useEvent } from "./event-data";
import { DatanyxParticleFooter } from "./DatanyxParticleFooter";
import { CustomCursor } from "./CustomCursor";
import { YDS_CONFIG } from "@/config/yds";
import "./review.css";
import "./motion.css";

// Navigation links mirroring Datanyx structure
const primaryLinks = [
  { to: "/", label: "Home" },
  { to: "/parties", label: "The Chamber & Parties" },
  { to: "/structure", label: "Rules of Procedure" },
  { to: "/organisers", label: "Organising Committee" },
  { to: "/results", label: "Results & Allocations" },
  { to: "/admin", label: "Secretariat Admin", isStaff: true },
  { to: "/register", label: "Registration" },
] as const;

export function SummitHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const path = useRouterState({ select: (state) => state.location.href });
  const currentPath = useRouterState({ select: (state) => state.location.pathname });
  const event = useEvent();

  // Close menu on route navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // Prevent background scroll when menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <>
      <header className="summit-header">
        <div className="summit-width summit-header-inner">
          {/* Left: 3-line Hamburger Menu Button (Datanyx style) */}
          <div className="summit-header-left">
            <button
              ref={menuButton}
              type="button"
              className={`summit-burger-btn ${menuOpen ? "is-open" : ""}`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="summit-left-menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span className="burger-icon" aria-hidden="true">
                <span className="burger-line line-1" />
                <span className="burger-line line-2" />
                <span className="burger-line line-3" />
              </span>
              <span className="burger-label">{menuOpen ? "CLOSE" : "MENU"}</span>
            </button>
          </div>

          {/* Center: Brand Wordmark */}
          <div className="summit-header-center">
            <Link to="/" className="summit-wordmark" aria-label="Youth Democratic Summit homepage">
              <span>
                YDS<span className="summit-brand-dot">.</span>
              </span>
              <div className="summit-wordmark-sub">
                <small className="sub-main">YOUTH PARLIAMENT</small>
                <small className="sub-inst">BY NSS MJCET</small>
              </div>
            </Link>
          </div>

          {/* Right: Clean minimal actions (Organisers + Registration) */}
          <div className="summit-header-right">
            <Link to="/organisers" className="summit-header-link" activeProps={{ className: "is-active" }}>
              Organisers
            </Link>
            <Link className="summit-button summit-button-gold header-register-btn" to="/register">
              {event.open ? "Register" : "Registration"}
            </Link>
          </div>
        </div>
      </header>

      {/* Datanyx Left-Slide Menu Overlay */}
      <div
        id="summit-left-menu"
        className={`datanyx-menu-overlay ${menuOpen ? "is-open" : ""}`}
        aria-hidden={!menuOpen}
      >
        {/* Dimmed Backdrop */}
        <div className="datanyx-menu-backdrop" onClick={() => setMenuOpen(false)} />

        {/* Left Side Drawer */}
        <nav className="datanyx-menu-drawer" aria-label="Primary site navigation">
          {/* Top Yellow Circular Close Button */}
          <div className="datanyx-drawer-header">
            <button
              type="button"
              className="datanyx-circle-close-btn"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
            >
              <X size={24} strokeWidth={2.5} />
            </button>
          </div>

          {/* Main Large Navigation Links */}
          <ul className="datanyx-nav-stack">
            {primaryLinks.map((item) => {
              const isActive = currentPath === item.to;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`datanyx-nav-link ${isActive ? "is-active" : ""}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {isActive && <span className="datanyx-active-dot">•</span>}
                    <span>{item.label}</span>
                    {item.isStaff && (
                      <span className="datanyx-staff-badge">
                        <ShieldCheck size={11} className="inline-icon" /> ADMIN
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Secondary "ALSO" Links */}
          <div className="datanyx-secondary-row">
            <span className="datanyx-also-label">ALSO</span>
            <Link to="/organisers" onClick={() => setMenuOpen(false)}>Organisers</Link>
            <Link to="/developers" onClick={() => setMenuOpen(false)}>Developers</Link>
            <a href="https://nssmjcet.org" target="_blank" rel="noreferrer">NSS MJCET</a>
          </div>

          {/* Definition List: WHEN / WHERE / CONTACT */}
          <dl className="datanyx-facts-dl">
            <div className="datanyx-fact-item">
              <dt>WHEN</dt>
              <dd>{YDS_CONFIG.dates || "Nov 2026"}</dd>
            </div>
            <div className="datanyx-fact-item">
              <dt>WHERE</dt>
              <dd>MJCET, Banjara Hills</dd>
            </div>
            <div className="datanyx-fact-item">
              <dt>CONTACT</dt>
              <dd>
                <a href="mailto:nssmjcet@mjcollege.ac.in">nssmjcet@mjcollege.ac.in</a>
              </dd>
            </div>
          </dl>

          {/* Bottom Row: Social Icons & Yellow Registration CTA Pill */}
          <div className="datanyx-drawer-bottom-bar">
            <div className="datanyx-social-icons">
              <a
                href={YDS_CONFIG.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="datanyx-icon-link"
                aria-label="Instagram"
              >
                <Instagram size={17} />
              </a>
              <a
                href="https://www.linkedin.com/company/nss-mjcet"
                target="_blank"
                rel="noreferrer"
                className="datanyx-icon-link"
                aria-label="LinkedIn"
              >
                <Linkedin size={17} />
              </a>
            </div>

            <Link
              to="/register"
              className="datanyx-cta-pill"
              onClick={() => setMenuOpen(false)}
            >
              <span>{event.open ? "Register team" : "Registration"}</span>
              <span className="pill-arrow-circle">
                <ArrowRight size={13} strokeWidth={2.5} />
              </span>
            </Link>
          </div>
        </nav>
      </div>
    </>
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
    <header className="summit-intro">
      <div className="summit-width">
        <span className="summit-label">{label}</span>
        <h1>{title}</h1>
        <p className="summit-intro-description">{description}</p>
        {children && <div style={{ marginTop: "1.5rem" }}>{children}</div>}
      </div>
    </header>
  );
}
