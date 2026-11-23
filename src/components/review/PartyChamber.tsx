import { Link } from "@tanstack/react-router";
import { type CSSProperties } from "react";
import { Emblem, PartyList, type DirectoryProps } from "./PartyDirectory";
import { partyLabel } from "./party-data";
import "./party-chamber.css";

const arcs = [
  { count: 7, radius: 26, rise: 36, start: 12, span: 156 },
  { count: 8, radius: 35, rise: 54, start: 9, span: 162 },
  { count: 10, radius: 45, rise: 74, start: 6, span: 168 },
];

function chamberPosition(index: number): CSSProperties {
  let offset = index;
  for (const arc of arcs) {
    if (offset < arc.count) {
      const angle = ((arc.start + (offset * arc.span) / (arc.count - 1)) * Math.PI) / 180;
      return {
        left: `${50 - Math.cos(angle) * arc.radius}%`,
        top: `${87 - Math.sin(angle) * arc.rise}%`,
      };
    }
    offset -= arc.count;
  }
  return {};
}

export function PartyChamber({
  parties,
  query,
  onSearch,
  selectedId,
  onSelect,
}: DirectoryProps & {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const selected = parties.find((p) => p.id === selectedId) ?? parties[0];
  return (
    <>
      {selected && parties.length <= 25 && (
        <section className="party-chamber" aria-label="Explore the chamber">
          <div className="chamber-plan">
            <header>
              <h2>The chamber</h2>
              <p>Select an emblem to open its brief.</p>
            </header>
            <div className="chamber-benches">
              <div className="chamber-arch chamber-arch-outer" aria-hidden="true" />
              <div className="chamber-arch chamber-arch-middle" aria-hidden="true" />
              <div className="chamber-arch chamber-arch-inner" aria-hidden="true" />
              <div className="chamber-dais" aria-hidden="true">
                Speaker
              </div>
              {parties.map((party, index) => (
                <button
                  type="button"
                  key={party.id}
                  style={chamberPosition(index)}
                  onClick={() => onSelect(party.id)}
                  className="chamber-party"
                  aria-label={partyLabel(party)}
                  aria-controls="chamber-docket"
                  aria-pressed={party.id === selected.id}
                  title={partyLabel(party)}
                >
                  <Emblem key={party.logoId} party={party} />
                </button>
              ))}
            </div>
          </div>
          <div className="chamber-docket" id="chamber-docket" aria-live="polite">
            <div className="docket-emblem" data-docket-emblem>
              <Emblem key={selected.id} party={selected} />
            </div>
            <p className="summit-label">{selected.classification || "Bloc to be published"}</p>
            <h2>{partyLabel(selected)}</h2>
            <p>{selected.ideology || "This party’s priorities have yet to be published."}</p>
            <Link
              to="/parties/$partyId"
              params={{ partyId: selected.id }}
              viewTransition
              className="summit-button docket-cta"
            >
              Open dossier
            </Link>
          </div>
        </section>
      )}
      <PartyList parties={parties} query={query} onSearch={onSearch} />
    </>
  );
}
