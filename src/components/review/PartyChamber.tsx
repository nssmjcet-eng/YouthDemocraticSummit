import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Award, Compass, Landmark, ShieldCheck } from "lucide-react";
import { type CSSProperties } from "react";
import { Emblem, PartyList, type DirectoryProps } from "./PartyDirectory";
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
        <section className="party-chamber" aria-label="Explore the parliamentary chamber">
          <div className="chamber-plan">
            <header className="chamber-plan-header">
              <div className="chamber-title-row">
                <span className="summit-label">HEMICYCLE SEATING ARCHITECTURE</span>
                <span className="chamber-seat-count-tag">
                  <Landmark size={13} className="inline-icon" /> 25 ACCREDITED BENCHES
                </span>
              </div>
              <h2 className="chamber-heading">
                The <em>Chamber.</em>
              </h2>
              <p className="chamber-subtext">
                Select any party emblem along the parliamentary hemicycle to inspect its delegation
                charter, political bloc, and legislative priorities.
              </p>
            </header>

            <div className="chamber-benches">
              {/* Radial Gangway Guidelines */}
              <div className="chamber-gangway gangway-left" aria-hidden="true" />
              <div className="chamber-gangway gangway-center" aria-hidden="true" />
              <div className="chamber-gangway gangway-right" aria-hidden="true" />

              {/* Hemicycle Arcs */}
              <div className="chamber-arch chamber-arch-outer" aria-hidden="true" />
              <div className="chamber-arch chamber-arch-middle" aria-hidden="true" />
              <div className="chamber-arch chamber-arch-inner" aria-hidden="true" />

              {/* Side Benches Labels */}
              <div className="chamber-wing-label wing-treasury" aria-hidden="true">
                TREASURY BENCHES
              </div>
              <div className="chamber-wing-label wing-opposition" aria-hidden="true">
                OPPOSITION BENCHES
              </div>

              {/* Speaker's Dais / Podium */}
              <div className="chamber-dais" aria-hidden="true">
                <div className="dais-pillar" />
                <span className="dais-badge">SPEAKER'S ROSTRUM</span>
              </div>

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
                    <span className="chamber-seat-glow" />
                    <span className="chamber-party-bezel">
                      <Emblem key={party.logoId} party={party} />
                    </span>
                    <span className="chamber-party-abbr-tooltip">{party.abbreviation || party.name.slice(0, 4)}</span>
                  </button>
                );
              })}
            </div>

            <div className="chamber-legend-bar">
              <span className="legend-item">
                <span className="legend-dot treasury-dot" /> Treasury Front
              </span>
              <span className="legend-item">
                <span className="legend-dot opposition-dot" /> Opposition Front
              </span>
              <span className="legend-item">
                <span className="legend-dot crossbench-dot" /> Cross Benches & Regional
              </span>
            </div>
          </div>

          {/* Dossier Card on Right */}
          <div className="chamber-docket" id="chamber-docket" aria-live="polite">
            <div className="docket-status-header">
              <span className="docket-status-tag">
                <ShieldCheck size={14} className="inline-icon" /> ACCREDITED DOSSIER
              </span>
              <span className="docket-bloc-pill">{selected.classification || "PARLIAMENTARY BLOC"}</span>
            </div>

            <div className="docket-emblem-container">
              <div className="docket-emblem-halo" />
              <div className="docket-emblem" data-docket-emblem>
                <Emblem key={selected.id} party={selected} />
              </div>
            </div>

            <div className="docket-meta-block">
              {selected.abbreviation && (
                <span className="docket-abbr-badge">{selected.abbreviation}</span>
              )}
              <h3 className="docket-party-name">{partyLabel(selected)}</h3>
              {selected.region && (
                <div className="docket-region-line">
                  <Compass size={14} className="inline-icon" />
                  <span>Regional Jurisdiction: <strong>{selected.region}</strong></span>
                </div>
              )}
            </div>

            <div className="docket-desc-box">
              <span className="docket-box-label">PRIORITIES & MANIFESTO</span>
              <p className="docket-description">
                {selected.ideology ||
                  selected.historyDescription?.slice(0, 180) ||
                  "A certified parliamentary delegation registered for legislative floor debates and committee review at the Youth Democratic Summit."}
              </p>
            </div>

            <div className="docket-footer-action">
              <Link
                to="/parties/$partyId"
                params={{ partyId: selected.id }}
                viewTransition
                className="docket-cta-button"
              >
                <span>Inspect Full Dossier</span>
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}
      <PartyList parties={parties} query={query} onSearch={onSearch} />
    </>
  );
}
