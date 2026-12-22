import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { partySnapshot } from "@/config/party-snapshot";
import { usePublicRecords } from "./event-data";
import { partyImage, type Party } from "./party-data";
import { ParliamentaryBlocCards } from "./BlocCards";
import "./roll-call.css";

export function PartyRollCall() {
  const { data } = usePublicRecords();
  const parties: Party[] = data?.parties ?? partySnapshot;
  const [position, setPosition] = useState(0);
  const length = parties.length;
  if (!length) return null;
  const index = ((position % length) + length) % length;
  const party = parties[index];
  if (!party) return null;
  const radius = Math.min(2, Math.floor((length - 1) / 2));
  const offsets = Array.from({ length: Math.min(length, 5) }, (_, i) => i - radius);
  function advance(direction: number) {
    setPosition((current) => current + direction);
  }
  return (
    <section className="roll-call" id="party-roll-call" aria-labelledby="roll-call-title">
      <div className="summit-width">
        <header className="roll-heading">
          <h2 id="roll-call-title">
            Party <em>roll call.</em>
          </h2>
          <Link to="/parties">
            Explore all {length} parties <ArrowUpRight size={16} />
          </Link>
        </header>
        <div className="roll-stage">
          <div className="roll-emblems" aria-hidden="true">
            <div className="roll-orbit" />
            {offsets.map((offset) => {
              const p = parties[(index + offset + length) % length]!;
              const src = partyImage(p);
              return (
                <span className="roll-seal" key={p.id} data-offset={offset}>
                  {src ? <img src={src} alt="" loading="lazy" /> : <b>{p.abbreviation}</b>}
                </span>
              );
            })}
          </div>
          <div className="roll-copy">
            <div aria-live="polite" aria-atomic="true">
              <div key={party.id} className="roll-detail">
                <p className="folio-label">
                  {party.abbreviation} · {party.classification}
                </p>
                <h3>
                  <Link to="/parties/$partyId" params={{ partyId: party.id }}>
                    {party.name} <ArrowUpRight aria-hidden="true" />
                  </Link>
                </h3>
                <p>{party.region || party.ideology}</p>
              </div>
            </div>
            {length > 1 && (
              <div className="roll-controls" role="group" aria-label="Browse parliamentary parties">
                <button onClick={() => advance(-1)} type="button" aria-label="Previous party">
                  <ArrowLeft />
                </button>
                <span>
                  {String(index + 1).padStart(2, "0")} / {length}
                </span>
                <button onClick={() => advance(1)} type="button" aria-label="Next party">
                  <ArrowRight />
                </button>
              </div>
            )}
          </div>
        </div>
        <ParliamentaryBlocCards parties={parties} />
      </div>
    </section>
  );
}
