import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, Landmark, Scale } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import chamber from "@/assets/parliament-chamber.jpg";
import { NSS_CONFIG } from "@/config/nss";
import { YDS_CONFIG } from "@/config/yds";
import { partySnapshot } from "@/config/party-snapshot";
import { useEvent } from "./event-data";
import "./home.css";

const { lsPerTeam, rsPerTeam, lokSabhaSeats, rajyaSabhaSeats, totalMPs, totalParties } = YDS_CONFIG;

export function HomePayoff({ isSkipped }: { isSkipped: boolean }) {
  const stage = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(false);
  const [billStage, setBillStage] = useState(1); // 1: Lok Sabha, 2: Rajya Sabha, 3: Enactment
  const event = useEvent();
  const PayoffTitle = isSkipped ? "h1" : "h2";

  // 3 completed preview party identities
  const previewParties = partySnapshot.slice(0, 3);

  useEffect(() => {
    const node = stage.current;
    if (!node || lit) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setLit(true);
          observer.disconnect();
          try {
            sessionStorage.setItem("yds-entered", "1");
          } catch {
            /* optional session preference */
          }
        }
      },
      { threshold: 0.28 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [lit]);

  return (
    <>
      {/* Chamber Payoff Section */}
      <section
        className="summit-payoff"
        id="chamber"
        ref={stage}
        data-lit={lit || isSkipped}
        aria-labelledby="chamber-title"
      >
        <img src={chamber} alt="" width={1920} height={1088} className="chamber-bg-image" />
        <div className="summit-payoff-inner summit-width">
          <div className="summit-payoff-copy">
            <span className="summit-label">Youth Democratic Summit Â· NSS MJCET</span>
            <PayoffTitle id="chamber-title" tabIndex={-1} className="chamber-main-headline">
              Take your seat
              <br />
              <em>in Parliament.</em>
            </PayoffTitle>
            <p className="chamber-mission-statement">
              Five delegates represent one party across two Housesâ€”take a position, build an
              alliance, and steer a national bill from debate to passage.
            </p>
            <div className="summit-action-row">
              <Link to="/register" className="summit-button summit-button-gold">
                Register your team
              </Link>
              <Link to="/structure" className="summit-button">
                Explore the Houses
              </Link>
            </div>
            <div className="summit-payoff-status-row">
              <span className="status-indicator-dot" />
              <Link className="summit-payoff-status" to="/register">
                {event.open
                  ? "Applications open"
                  : event.postponed
                    ? "Summit postponed Â· Registration closed"
                    : "Official registration closed Â· Preview open"}
              </Link>
            </div>
          </div>

          {/* Parliamentary Delegation Chamber Lights */}
          <div
            className="summit-seats"
            aria-label={`One team, ${lsPerTeam} Lok Sabha delegates and ${rsPerTeam} Rajya Sabha delegates`}
          >
            <p className="summit-label">One parliamentary delegation</p>
            <div className="summit-seat-row">
              {[
                [lsPerTeam, "Lok Sabha", "ls"],
                [rsPerTeam, "Rajya Sabha", "rs"],
              ].map(([count, house, code]) => (
                <div className="summit-seat-group" key={house}>
                  <div className={`summit-seat-lights seat-lights-${code}`} aria-hidden="true">
                    {Array.from({ length: Number(count) }, (_, i) => (
                      <span key={i} className={`summit-seat ${lit ? "is-illuminated" : ""}`}>
                        <i />
                      </span>
                    ))}
                  </div>
                  <strong>
                    {count} {house} Seats
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Confirmed Event Details Bulletin */}
      <section className="summit-note" id="schedule">
        <div className="summit-width summit-note-grid">
          <div>
            <span className="summit-label">01 // EVENT BULLETIN</span>
            <h2>{event.postponed ? event.title : "Confirmed Summit Details"}</h2>
            <p className="bulletin-subtitle">
              Key operational details and schedule for accredited delegates and collegiate delegations.
            </p>
          </div>
          <div>
            {event.postponed && <p className="postponed-callout">{event.message}</p>}
            <dl className="bulletin-dl">
              <div>
                <dt>Dates</dt>
                <dd>
                  {event.record?.revisedDates ??
                    (event.postponed ? "Awaiting revised dates" : YDS_CONFIG.dates)}
                </dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>
                  {event.record?.revisedVenue ??
                    (event.postponed ? "MJCET Campus Auditorium, Hyderabad" : YDS_CONFIG.venue)}
                </dd>
              </div>
              <div>
                <dt>Registration Fee</dt>
                <dd>Free of Cost Â· Strict Merit-Based Selection</dd>
              </div>
              <div>
                <dt>Team Size</dt>
                <dd>5 Delegates per Delegation (3 Lok Sabha + 2 Rajya Sabha)</dd>
              </div>
            </dl>
            <div style={{ marginTop: "1.25rem" }}>
              <Link className="summit-text-link" to="/register">
                Check delegate accreditation status â†’
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Explanation of Two Houses: Following a Bill */}
      <section className="summit-floor" id="houses-journey">
        <div className="summit-width">
          <div className="section-head-centered">
            <span className="summit-label">02 // PARLIAMENTARY PROCEDURE</span>
            <h2>
              Two Houses. <em>One national bill.</em>
            </h2>
            <p className="section-subtext">
              Follow how legislation navigates from first reading on the Lok Sabha floor to
              specialized Rajya Sabha committee scrutiny before receiving presidential assent.
            </p>
          </div>

          {/* Interactive Bill Journey Stepper */}
          <div className="bill-journey-interactive">
            <div className="bill-journey-nav">
              <button
                type="button"
                className={`journey-step-btn ${billStage === 1 ? "is-active" : ""}`}
                onClick={() => setBillStage(1)}
              >
                <span className="step-badge">STAGE 01</span>
                <strong>Lok Sabha Debate</strong>
                <small>{lokSabhaSeats} MPs Â· Introduction & Voting</small>
              </button>
              <button
                type="button"
                className={`journey-step-btn ${billStage === 2 ? "is-active" : ""}`}
                onClick={() => setBillStage(2)}
              >
                <span className="step-badge">STAGE 02</span>
                <strong>Rajya Sabha Scrutiny</strong>
                <small>{rajyaSabhaSeats} MPs Â· Clause Amendments</small>
              </button>
              <button
                type="button"
                className={`journey-step-btn ${billStage === 3 ? "is-active" : ""}`}
                onClick={() => setBillStage(3)}
              >
                <span className="step-badge">STAGE 03</span>
                <strong>Presidential Assent</strong>
                <small>National Law Enactment</small>
              </button>
            </div>

            <div className="bill-journey-display">
              {billStage === 1 && (
                <div className="journey-stage-panel stage-lok-sabha">
                  <div className="stage-icon-wrap ls-accent">
                    <Landmark size={36} />
                  </div>
                  <div className="stage-text-block">
                    <span className="stage-chamber-tag">THE LOWER HOUSE Â· LOK SABHA</span>
                    <h3>Question Hour & Clause-by-Clause Debate</h3>
                    <p>
                      The bill is introduced by the ruling front on the floor of the Lok Sabha.
                      Three delegates from each party interrogate ministers, raise points of order,
                      and vote on critical amendments. When the division bell rings, delegates cast
                      their vote on the chamber's electronic division board.
                    </p>
                    <div className="stage-highlights">
                      <span className="highlight-pill">âœ“ 3 Delegates per Delegation</span>
                      <span className="highlight-pill">âœ“ Urgent Calling Attention Motions</span>
                      <span className="highlight-pill">âœ“ Simple Majority Voting</span>
                    </div>
                  </div>
                </div>
              )}

              {billStage === 2 && (
                <div className="journey-stage-panel stage-rajya-sabha">
                  <div className="stage-icon-wrap rs-accent">
                    <Scale size={36} />
                  </div>
                  <div className="stage-text-block">
                    <span className="stage-chamber-tag">THE UPPER HOUSE Â· RAJYA SABHA</span>
                    <h3>Federal Scrutiny & Elder Statesmanship</h3>
                    <p>
                      Transmitted bills arrive at the Council of States. Two senior delegates per party
                      evaluate the federal impact of legislation on regional states. Through select
                      committees and intense bipartisan deliberation, the Rajya Sabha suggests
                      statutory revisions to ensure constitutional balance.
                    </p>
                    <div className="stage-highlights">
                      <span className="highlight-pill">âœ“ 2 Delegates per Delegation</span>
                      <span className="highlight-pill">âœ“ Regional Federal Protections</span>
                      <span className="highlight-pill">âœ“ Committee Inquiry Sessions</span>
                    </div>
                  </div>
                </div>
              )}

              {billStage === 3 && (
                <div className="journey-stage-panel stage-enactment">
                  <div className="stage-icon-wrap law-accent">
                    <CheckCircle2 size={36} />
                  </div>
                  <div className="stage-text-block">
                    <span className="stage-chamber-tag">CONSTITUTIONAL PASSAGE</span>
                    <h3>Joint Session & Gazetted Enactment</h3>
                    <p>
                      Once consensus is achieved between both Houses (or resolved in a dramatic Joint
                      Sitting), the ratified bill receives ceremonial presidential assent and is formally
                      entered into the official Gazetted Record of the Youth Democratic Summit.
                    </p>
                    <div className="stage-highlights">
                      <span className="highlight-pill">âœ“ Official Gazette Notification</span>
                      <span className="highlight-pill">âœ“ National Delegation Awards</span>
                      <span className="highlight-pill">âœ“ Best Parliamentarian Accolades</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ textAlign: "center", marginTop: "1.75rem" }}>
              <Link to="/structure" className="summit-button">
                Read Full Rules of Procedure on /structure â†’
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Party Identities Preview */}
      <section className="summit-preview-parties">
        <div className="summit-width">
          <div className="party-preview-top-row">
            <div>
              <span className="summit-label">03 // DELEGATION PREVIEW</span>
              <h2>Accredited Parties</h2>
              <p className="section-subtext">
                Preview of approved parliamentary blocs. Each party holds an approved historical charter,
                regional manifesto, and policy brief.
              </p>
            </div>
            <Link to="/parties" className="summit-button summit-button-gold">
              Explore All 25 Parties â†’
            </Link>
          </div>

          <div className="party-preview-cards-grid">
            {previewParties.map((party) => (
              <div key={party.id} className="preview-placard-card">
                <div className="preview-placard-top">
                  <span className="preview-bloc-tag">{party.classification || "PARLIAMENTARY BLOC"}</span>
                  <span className="preview-region-tag">{party.region || "National"}</span>
                </div>

                <div className="preview-emblem-wrap">
                  <img
                    src={`/published-material/${party.logoId}.webp`}
                    alt={party.name}
                    width={100}
                    height={100}
                    className="preview-emblem-img"
                  />
                </div>

                <div className="preview-placard-body">
                  <span className="preview-abbr">{party.abbreviation}</span>
                  <h3 className="preview-name">{party.name}</h3>
                  <p className="preview-desc">{party.historyDescription?.slice(0, 140)}...</p>
                </div>

                <div className="preview-placard-footer">
                  <Link
                    to="/parties/$partyId"
                    params={{ partyId: party.id }}
                    className="summit-text-link"
                    style={{ fontSize: "0.85rem" }}
                  >
                    Read full party brief <ArrowUpRight size={14} className="inline-icon" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NSS Presenting Organization */}
      <section className="summit-nss" id="nss">
        <div className="summit-width summit-nss-inner">
          <div>
            <span className="summit-label">PRESENTING INSTITUTION</span>
            <h2>{NSS_CONFIG.title}</h2>
          </div>
          <div>
            <p>{NSS_CONFIG.description[0]}</p>
            <div style={{ marginTop: "1rem" }}>
              <a href={NSS_CONFIG.websiteUrl} className="summit-text-link" target="_blank" rel="noreferrer">
                Visit NSS MJCET Official Portal <ArrowUpRight size={14} className="inline-icon" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
