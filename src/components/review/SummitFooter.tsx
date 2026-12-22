import { Link } from "@tanstack/react-router";
import { ArrowUp, ArrowUpRight, ArrowRight, BookOpen, Check, Instagram } from "lucide-react";
import { useEffect, useState } from "react";
import { YDS_CONFIG } from "@/config/yds";
import { useEvent } from "./event-data";
import { CustomCursor } from "./CustomCursor";
import "./datanyx-footer.css";

const links = [
  ["/", "Home"],
  ["/structure", "Programme"],
  ["/parties", "Parties"],
  ["/results", "Results"],
  ["/organisers", "Organisers"],
  ["/sponsors", "Sponsors"],
  ["/register", "Registration"],
  ["/code-of-conduct", "Code of Conduct"],
] as const;
const campusQuery = encodeURIComponent("Muffakham Jah College of Engineering and Technology, Road No. 3, Banjara Hills, Hyderabad");


export function SummitFooter() {
  const event = useEvent();
  const email=event.info.contact;
  const [copyStatus, setCopyStatus] = useState("");
  useEffect(() => {
    if (!copyStatus) return;
    const timer = setTimeout(() => setCopyStatus(""), 2200);
    return () => clearTimeout(timer);
  }, [copyStatus]);
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the address to copy");
    }
  }
  return (
    <footer className="summit-closing" id="site-footer">
      <CustomCursor />
      <div className="summit-width">
        <div className="closing-lead">
          <div><p className="folio-label">Presented by NSS MJCET</p><h2>Youth Democratic<br/><em className="closing-verbs" aria-label="Summit"><span aria-hidden="true"><b>Summit.</b><b>Assembly.</b><b>Debate.</b></span></em></h2></div>
          <Link className="closing-programme" to="/structure" hash="days">
            <BookOpen size={25} strokeWidth={1.3} aria-hidden="true" />
            <span>Order of business</span>
            <ArrowRight size={20} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
        <div className="closing-visit">
          <dl className="closing-facts">
            <div>
              <dt>When</dt>
              <dd data-lens>
                {event.postponed && !event.record.revisedDates
                  ? "Dates to be confirmed"
                  : event.record.revisedDates === YDS_CONFIG.dates
                    ? YDS_CONFIG.datesShort
                    : event.record.revisedDates || YDS_CONFIG.datesShort}
              </dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd data-lens>{event.record.revisedVenue || YDS_CONFIG.venue}</dd>
            </div>
            <div>
              <dt>Get in touch</dt>
              <dd>
                <a href={`mailto:${email}`}>{email}</a>{" "}
                <button type="button" onClick={copyEmail} aria-label="Copy contact email">
                  {copyStatus === "Copied" ? <Check size={15} /> : "Copy"}
                </button>
              </dd>
              <small role="status">{copyStatus}</small>
            </div>
            <div className="closing-queries">
              <dt>For queries</dt>
              <dd><a href="tel:+919963743377">Ayan · 99637 43377</a></dd>
              <dd><a href="tel:+919963893388">Adnan · 99638 93388</a></dd>
            </div>
          </dl>
          <section className="closing-map" aria-label="Find us">
            <h3>Find us</h3>
            <p>MJCET · Road No. 3, Banjara Hills</p>
            <iframe title="Google Maps · MJCET campus in Banjara Hills" src={`https://maps.google.com/maps?q=${campusQuery}&z=16&output=embed`} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
            <a href={`https://www.google.com/maps/search/?api=1&query=${campusQuery}`} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
          </section>
        </div>
        <nav className="closing-links" aria-label="Footer navigation">
          {links.map(([to, label]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <a
            className="closing-team"
            href="https://www.linkedin.com/in/shaik-adnan-hyder/"
            target="_blank"
            rel="noreferrer"
          >
            <span>Designed &amp; Developed by</span> Shaik Adnan Hyder <ArrowUpRight size={14} />
          </a>
          <div className="closing-team" style={{ gap: '0.6rem', flexWrap: 'wrap' }}>
            <span>Concept &amp; Ideation of Sansad Live by</span>
            <a
              href="https://www.linkedin.com/in/mohammed-meraj-uddin-0751a6396"
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
            >
              Muhammad Meraj Uddin <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <div className="closing-credit">
          <span>NSS MJCET · Hyderabad</span>
          <span>© 2026 Youth Democratic Summit</span>
          <div>
            <a href={YDS_CONFIG.instagramUrl} aria-label="YDS on Instagram">
              <Instagram size={18} />
            </a>
            <a href={YDS_CONFIG.mediumUrl} target="_blank" rel="noreferrer" aria-label="NSS MJCET on Medium">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z" />
              </svg>
            </a>
            <a href="#site-top" aria-label="Back to top">
              <ArrowUp size={18} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
