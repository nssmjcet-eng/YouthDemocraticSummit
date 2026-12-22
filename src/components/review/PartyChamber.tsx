import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { type CSSProperties } from "react";
import { Emblem, type DirectoryProps } from "./PartyDirectory";
import { partyLabel } from "./party-data";
import "./party-chamber.css";

const arcs = [
  { count: 7, radius: 26, rise: 36, start: 14, span: 152 },
  { count: 8, radius: 36, rise: 54, start: 10, span: 160 },
  { count: 10, radius: 46, rise: 73, start: 7, span: 166 },
];

function chamberPosition(index: number): CSSProperties {
  let offset = index;
  for (const arc of arcs) {
    if (offset < arc.count) {
      const angle = ((arc.start + (offset * arc.span) / (arc.count - 1)) * Math.PI) / 180;
      return {
        left: `${50 - Math.cos(angle) * arc.radius}%`,
        top: `${88 - Math.sin(angle) * arc.rise}%`,
      };
    }
    offset -= arc.count;
  }
  return {};
}

export function PartyChamber({
  parties,
  selectedId,
  onSelect,
}: Pick<DirectoryProps, "parties"> & {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const selected = parties.find((p) => p.id === selectedId) ?? parties[0];

  return (
    <>
      {selected && parties.length <= 25 && (
        <section className="party-chamber" aria-label="Explore the parliamentary chamber">
          <div className="chamber-plan">
            <header className="chamber-plan-header">
              <h2 className="chamber-heading">The seating plan.</h2>
              <p>Select a party emblem to explore its delegation.</p>
            </header>
            <div className="chamber-benches">
              {/* Hemicycle Arcs */}
              <div className="chamber-arch chamber-arch-outer" aria-hidden="true" />
              <div className="chamber-arch chamber-arch-middle" aria-hidden="true" />
              <div className="chamber-arch chamber-arch-inner" aria-hidden="true" />

              <span className="chamber-rostrum" aria-hidden="true">
                Speaker
              </span>
              {/* Party Seat Pins */}
              {parties.map((party, index) => {
                const isSelected = party.id === selected.id;
                return (
                  <button
                    type="button"
                    key={party.id}
                    style={chamberPosition(index)}
                    onClick={() => onSelect(party.id)}
                    className={`chamber-party ${isSelected ? "is-selected" : ""}`}
                    aria-label={partyLabel(party)}
                    aria-controls="chamber-docket"
                    aria-pressed={isSelected}
                    title={partyLabel(party)}
                  >
                    <span className="chamber-party-bezel">
                      <Emblem key={party.logoId} party={party} />
                    </span>
                    <span className="chamber-party-abbr-tooltip">
                      {party.abbreviation || party.name.slice(0, 4)}
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="chamber-picker">
              Find a party
              <select
                value={selected.id}
                aria-controls="chamber-docket"
                onChange={(event) => onSelect(event.target.value)}
              >
                {parties.map((party) => (
                  <option key={party.id} value={party.id}>
                    {partyLabel(party)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="chamber-docket" id="chamber-docket" aria-live="polite">
            <div className="bench-summary" key={selected.id}>
              <p className="folio-label">
                {[selected.abbreviation, selected.classification].filter(Boolean).join(" · ")}
              </p>
              <span className="dp-party-emblem">
                <Emblem key={selected.id} party={selected} />
              </span>
              <h3>{partyLabel(selected)}</h3>
              {selected.region && <p className="bench-region">{selected.region}</p>}
              <p>{selected.ideology}</p>
              <Link
                to="/parties/$partyId"
                params={{ partyId: selected.id }}
                className="bench-profile"
                viewTransition
              >
                Read party brief <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
