import { Link } from "@tanstack/react-router";
import { Landmark, Scale, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import chamber from "@/assets/parliament-chamber.jpg";
import { NSS_CONFIG } from "@/config/nss";
import { YDS_CONFIG } from "@/config/yds";
import { useEvent } from "./event-data";
import "./home.css";

const { lsPerTeam, rsPerTeam, lokSabhaSeats, rajyaSabhaSeats, totalMPs, totalParties } = YDS_CONFIG;

export function HomePayoff({ isSkipped }: { isSkipped: boolean }) {
  const stage = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(false);
  const event = useEvent();
  const PayoffTitle = isSkipped ? "h1" : "h2";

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
      { threshold: 0.32 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [lit]);

  return (
    <>
      <section
        className="summit-payoff"
        id="chamber"
        ref={stage}
        data-lit={lit || isSkipped}
        aria-labelledby="chamber-title"
      >
        <img src={chamber} alt="" width={1920} height={1088} />
        <div className="summit-payoff-inner summit-width">
          <div className="summit-payoff-copy">
            <p className="summit-label">Youth Democratic Summit · NSS MJCET</p>
            <PayoffTitle id="chamber-title" tabIndex={-1}>
              Take your seat
              <br />
              <em>in the House.</em>
            </PayoffTitle>
            <p>
              Five delegates represent one party across two Houses. Take a position, build an
              alliance and bring a bill to the floor.
            </p>
            <div className="summit-action-row">
              <Link to="/parties" className="summit-button summit-button-gold">
                Explore the parties
              </Link>
              <Link to="/register" className="summit-button">
                Register your team
              </Link>
            </div>
            <Link className="summit-payoff-status" to="/register">
              {event.open
                ? "Applications open"
                : event.postponed
                  ? "Summit postponed · Registration closed"
                  : "Registration closed"}
            </Link>
          </div>
          <div
            className="summit-seats"
            aria-label={`One team, ${lsPerTeam} Lok Sabha delegates and ${rsPerTeam} Rajya Sabha delegates`}
          >
            <p className="summit-label">One parliamentary delegation</p>
            <div className="summit-seat-row">
              {[
                [lsPerTeam, "Lok Sabha"],
                [rsPerTeam, "Rajya Sabha"],
              ].map(([count, house]) => (
                <div className="summit-seat-group" key={house}>
                  <div className="summit-seat-lights" aria-hidden="true">
                    {Array.from({ length: Number(count) }, (_, i) => (
                      <span key={i} className="summit-seat">
                        <i />
                      </span>
                    ))}
                  </div>
                  <strong>
                    {count} {house}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="summit-note" id="schedule">
        <div className="summit-width summit-note-grid">
          <div>
            <p className="summit-label">Event bulletin</p>
            <h2>{event.postponed ? event.title : "Plan your summit."}</h2>
          </div>
          <div>
            {event.postponed && <p>{event.message}</p>}
            <dl>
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
                    (event.postponed ? "Awaiting venue confirmation" : YDS_CONFIG.venue)}
                </dd>
              </div>
              <div>
                <dt>Application fee</dt>
                <dd>Free · Selection-based</dd>
              </div>
            </dl>
            <Link className="summit-text-link" to="/register">
              See registration status
            </Link>
          </div>
        </div>
      </section>
      <section className="summit-floor" id="about">
        <div className="summit-width">
          <p className="summit-label">On the floor</p>
          <h2>
            Two Houses. <em>One bill.</em>
          </h2>
          <div className="summit-floor-grid">
            <Link to="/structure" hash="lok-sabha">
              <Landmark />
              <strong>{lokSabhaSeats}</strong>
              <span>Lok Sabha delegates</span>
              <small>Question, debate and vote</small>
            </Link>
            <Link to="/structure" hash="rajya-sabha">
              <Scale />
              <strong>{rajyaSabhaSeats}</strong>
              <span>Rajya Sabha delegates</span>
              <small>Scrutinise the bill</small>
            </Link>
            <Link to="/parties">
              <Users />
              <strong>{totalParties}</strong>
              <span>Parliamentary parties</span>
              <small>{totalMPs} delegates across both Houses</small>
            </Link>
          </div>
        </div>
      </section>
      <section className="summit-nss" id="nss">
        <div className="summit-width summit-nss-inner">
          <div>
            <p className="summit-label">Presented by</p>
            <h2>{NSS_CONFIG.title}</h2>
          </div>
          <div>
            <p>{NSS_CONFIG.description[0]}</p>
            <a href={NSS_CONFIG.websiteUrl} className="summit-text-link">
              Visit NSS MJCET
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
