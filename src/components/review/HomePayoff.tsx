import {displayDate,eventRange} from '@/config/official-event';
import { useQuery } from '@tanstack/react-query';
import { getSansadPreview } from '@/functions/sansad';
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Monitor } from "lucide-react";
import chamberPhoto from "@/assets/parliament-chamber.jpg";
import { SittingSequence } from "./SittingSequence";
import { YDS_CONFIG } from "@/config/yds";
import { PartyRollCall } from "./PartyRollCall";

import { useEvent } from "./event-data";
import { ParliamentaryLibrary } from "./ParliamentaryLibrary";
import { SummitClock } from "./SummitClock";
import "./home.css";
import "./house-home.css";
import "./sitting-sequence.css";
import "../sansad/sansad.css";

export function HomePayoff({ isSkipped }: { isSkipped: boolean }) {
  const event = useEvent();
  const { data: live } = useQuery({queryKey:['sansad-home-preview'], queryFn:()=>getSansadPreview(), staleTime:30000, refetchInterval:180000});
  return (
    <div className="house-home" id="chamber">
      {event.postponed && (
        <aside className="house-notice">
          <div className="summit-width">
            <strong>{event.title}</strong>
            <p>{event.message}</p>
          </div>
        </aside>
      )}
      <p className="viewing-tip">
        <Monitor size={19} aria-hidden="true" />
        <span>For the best experience, use a laptop, desktop or tablet.</span>
      </p>
      <SittingSequence
        primaryHeading={isSkipped}
        dates={
          event.record.revisedDates === YDS_CONFIG.dates
            ? YDS_CONFIG.datesShort
            : event.record.revisedDates ||
              (event.postponed ? "Dates to be confirmed" : YDS_CONFIG.datesShort)
        }
        venue={event.record.revisedVenue || YDS_CONFIG.venue}
      />
      <SummitClock />
      <ParliamentaryLibrary />
      <section className="home-sansad-section" id="sansad-live">
        <div className="summit-width home-sansad-grid">
          <div className="space-y-4">
            <p className="folio-label">SANSAD LIVE · Democracy in Motion</p>
            <h2 className="home-sansad-title">
              SANSAD <em>Live.</em>
            </h2>
            <p className="text-sm sm:text-base text-[#425644] leading-relaxed max-w-xl">
              Witness parliamentary democracy as it unfolds. Follow recognised speakers, legislative discussions, parliamentary proceedings, electronic divisions and official voting outcomes from the Lok Sabha and Rajya Sabha.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/sansad-live" viewTransition className="summit-button">
                Enter Sansad Live <ArrowUpRight size={16} className="ml-1.5" />
              </Link>
            </div>
          </div>
          <figure className="home-broadcast-gate">
            <img src={chamberPhoto} alt="" loading="lazy" width="960" height="520" />
            <figcaption>
              <span>{live?.publicVisibility?.replaceAll('_',' ') || 'Parliamentary coverage'}</span>
              <strong>{live?.title || 'Lok Sabha & Rajya Sabha'}</strong>
            </figcaption>
          </figure>
        </div>
      </section>
      <PartyRollCall />
      <section id="faq" className="summit-width archive-faq"><h2>Frequently asked <em>questions.</em></h2><div className="faq-questions">
        {[
          ["Who can register?", "Apply as a team of five students. Registration is free. Each delegate may appear on one team only."],
          ["How are the seats divided?", "Each team fields three Lok Sabha members and two Rajya Sabha members."],
          ["When are teams and parties announced?", `The shortlist and waitlist are scheduled for ${displayDate(event.info.resultsAt)}. The organising committee publishes party allocations with the confirmed finalists.`],
          ["When and where does the summit meet?", `The summit runs ${event.record.revisedDates || eventRange(event.info)} at ${event.record.revisedVenue || event.info.venue}.`],
          ["What should we prepare?", "Read the political briefings for all four blocs and the three-day programme. Bring questions, proposed amendments and evidence for the AI regulation bill."],
        ].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <details><summary>Which rules apply during the summit?</summary><p>All participants agree to the <Link to="/code-of-conduct">Code of Conduct and Parliamentary Ethics</Link>.</p></details>
      </div></section>

    </div>
  );
}
