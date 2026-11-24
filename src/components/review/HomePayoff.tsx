import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Compass,
  FileCheck,
  Landmark,
  MapPin,
  Scale,
  Users2,
} from "lucide-react";
import { useState } from "react";
import { NSS_CONFIG } from "@/config/nss";
import { YDS_CONFIG } from "@/config/yds";
import { partySnapshot } from "@/config/party-snapshot";
import { useEvent } from "./event-data";
import { KineticText } from "./KineticText";
import "./home.css";

const { lokSabhaSeats, rajyaSabhaSeats } = YDS_CONFIG;

export function HomePayoff({ isSkipped }: { isSkipped: boolean }) {
  const [billStage, setBillStage] = useState(1); // 1: Lok Sabha, 2: Rajya Sabha, 3: Enactment
  const event = useEvent();
  const BulletinTag = isSkipped ? "h1" : "h2";

  // 3 completed preview party identities
  const previewParties = partySnapshot.slice(0, 3);

  return (
    <div className="home-content-wrap" id="chamber">
      {/* ── Key Metrics Ticker (Datanyx style) ── */}
      <section className="summit-ticker-bar">
        <div className="summit-width ticker-inner">
          <div className="ticker-item">
            <span className="ticker-val">25</span>
            <span className="ticker-label">PARLIAMENTARY PARTIES</span>
          </div>
          <div className="ticker-divider" aria-hidden="true">/</div>
          <div className="ticker-item">
            <span className="ticker-val">125</span>
            <span className="ticker-label">ACCREDITED SEATS</span>
          </div>
          <div className="ticker-divider" aria-hidden="true">/</div>
          <div className="ticker-item">
            <span className="ticker-val">2</span>
            <span className="ticker-label">SOVEREIGN HOUSES</span>
          </div>
          <div className="ticker-divider" aria-hidden="true">/</div>
          <div className="ticker-item">
            <span className="ticker-val">100%</span>
            <span className="ticker-label">MERIT-BASED ACCREDITATION</span>
          </div>
        </div>
      </section>

      {/* ── Confirmed Event Details Bento (Datanyx Inspired) ── */}
      <section className="summit-bento-section" id="schedule">
        <div className="summit-width">
          <div className="bento-section-head">
            <span className="summit-label">01 // EVENT BULLETIN</span>
            <BulletinTag className="bento-headline">
              <KineticText>
                {event.postponed ? "Summit Operational Bulletin" : "Confirmed Summit Details"}
              </KineticText>
            </BulletinTag>
            <p className="bento-subtitle">
              Key operational parameters, venue directives, and accreditation guidelines for collegiate delegations.
            </p>
          </div>

          {event.postponed && (
            <div className="postponed-glow-banner">
              <div className="postponed-indicator" />
              <div className="postponed-text">
                <strong>{event.title}</strong>
                <p>{event.message}</p>
              </div>
            </div>
          )}

          {/* Bento Grid */}
          <div className="bento-cards-grid">
            {/* Card 1: Schedule & Dates */}
            <div className="bento-card bento-card-glow">
              <div className="bento-card-top">
                <span className="bento-icon-pill">
                  <Calendar size={18} />
                </span>
                <span className="bento-badge">SESSION CALENDAR</span>
              </div>
              <h3 className="bento-card-title">Event Schedule</h3>
              <p className="bento-card-val">
                {event.record?.revisedDates ??
                  (event.postponed ? "Awaiting Revised Dates" : YDS_CONFIG.dates)}
              </p>
              <p className="bento-card-sub">
                3 Days of Legislative Hearings, Committee Inquiries & Joint Floor Voting.
              </p>
            </div>

            {/* Card 2: Venue Directive */}
            <div className="bento-card bento-card-glow">
              <div className="bento-card-top">
                <span className="bento-icon-pill">
                  <MapPin size={18} />
                </span>
                <span className="bento-badge">CHAMBER VENUE</span>
              </div>
              <h3 className="bento-card-title">Chamber Location</h3>
              <p className="bento-card-val">MJCET Campus Auditorium</p>
              <p className="bento-card-sub">
                Mount Pleasant, Road No. 3, Banjara Hills, Hyderabad — 500034.
              </p>
            </div>

            {/* Card 3: Free Accreditation */}
            <div className="bento-card bento-card-glow">
              <div className="bento-card-top">
                <span className="bento-icon-pill">
                  <FileCheck size={18} />
                </span>
                <span className="bento-badge">MERIT SELECTION</span>
              </div>
              <h3 className="bento-card-title">Registration Fee</h3>
              <p className="bento-card-val" style={{ color: "#10b981" }}>Free of Cost</p>
              <p className="bento-card-sub">
                Zero delegate fees. Applications undergo blinded academic evaluation.
              </p>
            </div>

            {/* Card 4: Delegation Composition */}
            <div className="bento-card bento-card-glow">
              <div className="bento-card-top">
                <span className="bento-icon-pill">
                  <Users2 size={18} />
                </span>
                <span className="bento-badge">TEAM SIZE</span>
              </div>
              <h3 className="bento-card-title">Delegation Roster</h3>
              <p className="bento-card-val">5 Collegiate MPs</p>
              <p className="bento-card-sub">
                3 MPs seated in the Lok Sabha + 2 Senior MPs in the Rajya Sabha.
              </p>
            </div>
          </div>

          <div className="bento-cta-row">
            <Link to="/register" className="summit-button summit-button-gold bento-primary-cta">
              Check Delegate Accreditation Status <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Visual Explanation of Two Houses: Following a Bill ── */}
      <section className="summit-floor" id="houses-journey">
        <div className="summit-width">
          <div className="section-head-centered">
            <span className="summit-label">02 // PARLIAMENTARY PROCEDURE</span>
            <h2 className="kinetic-heading-interactive">
              <KineticText>Two Houses. One national bill.</KineticText>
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
                <small>{lokSabhaSeats} MPs · Introduction & Voting</small>
              </button>
              <button
                type="button"
                className={`journey-step-btn ${billStage === 2 ? "is-active" : ""}`}
                onClick={() => setBillStage(2)}
              >
                <span className="step-badge">STAGE 02</span>
                <strong>Rajya Sabha Scrutiny</strong>
                <small>{rajyaSabhaSeats} MPs · Clause Amendments</small>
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
                    <span className="stage-chamber-tag">THE LOWER HOUSE · LOK SABHA</span>
                    <h3>Question Hour & Clause-by-Clause Debate</h3>
                    <p>
                      The bill is introduced by the ruling front on the floor of the Lok Sabha.
                      Three delegates from each party interrogate ministers, raise points of order,
                      and vote on critical amendments. When the division bell rings, delegates cast
                      their vote on the chamber's electronic division board.
                    </p>
                    <div className="stage-highlights">
                      <span className="highlight-pill">3 Delegates per Delegation</span>
                      <span className="highlight-pill">Urgent Calling Attention Motions</span>
                      <span className="highlight-pill">Simple Majority Voting</span>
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
                    <span className="stage-chamber-tag">THE UPPER HOUSE · RAJYA SABHA</span>
                    <h3>Federal Scrutiny & Elder Statesmanship</h3>
                    <p>
                      Transmitted bills arrive at the Council of States. Two senior delegates per party
                      evaluate the federal impact of legislation on regional states. Through select
                      committees and intense bipartisan deliberation, the Rajya Sabha suggests
                      statutory revisions to ensure constitutional balance.
                    </p>
                    <div className="stage-highlights">
                      <span className="highlight-pill">2 Delegates per Delegation</span>
                      <span className="highlight-pill">Regional Federal Protections</span>
                      <span className="highlight-pill">Committee Inquiry Sessions</span>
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
                      <span className="highlight-pill">Official Gazette Notification</span>
                      <span className="highlight-pill">National Delegation Awards</span>
                      <span className="highlight-pill">Best Parliamentarian Accolades</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ textAlign: "center", marginTop: "2rem" }}>
              <Link to="/structure" className="summit-button">
                Read Full Rules of Procedure on /structure →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3 Party Identities Preview ── */}
      <section className="summit-preview-parties">
        <div className="summit-width">
          <div className="party-preview-top-row">
            <div>
              <span className="summit-label">03 // DELEGATION PREVIEW</span>
              <h2>
                <KineticText>Accredited Parties</KineticText>
              </h2>
              <p className="section-subtext">
                Preview of approved parliamentary blocs. Each party holds an approved historical charter,
                regional manifesto, and policy brief.
              </p>
            </div>
            <Link to="/parties" className="summit-button summit-button-gold">
              Explore All 25 Parties →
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

      {/* ── NSS Presenting Organization ── */}
      <section className="summit-nss" id="nss">
        <div className="summit-width summit-nss-inner">
          <div>
            <span className="summit-label">PRESENTING INSTITUTION</span>
            <h2>
              <KineticText>{NSS_CONFIG.title}</KineticText>
            </h2>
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
    </div>
  );
}
