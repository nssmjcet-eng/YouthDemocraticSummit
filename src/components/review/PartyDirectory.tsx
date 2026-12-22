import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Landmark, Search } from "lucide-react";
import { useState } from "react";
import { partyImage, partyLabel, type Party } from "./party-data";
import "./parties.css";

export function Emblem({ party }: { party: Party }) {
  const [failed, setFailed] = useState(false);
  const src = partyImage(party);
  return src && !failed ? (
    <img
      src={src}
      width="120"
      height="120"
      alt={`${party.name} emblem`}
      onError={() => setFailed(true)}
    />
  ) : (
    <Landmark aria-hidden="true" />
  );
}

export type DirectoryProps = {
  parties: Party[];
  query: string;
  onSearch: (query: string) => void;
};

function PartyPlacard({ party }: { party: Party }) {
  const [flipped, setFlipped] = useState(false);
  const detailsId = "brief-" + party.id;
  return (
    <article
      className="party-placard"
      data-flipped={flipped}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setFlipped(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse" && !e.currentTarget.contains(document.activeElement))
          setFlipped(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFlipped(false);
      }}
    >
      <Link className="mobile-party-link" to="/parties/$partyId" params={{partyId:party.id}}>
        <span className="mobile-party-emblem"><Emblem party={party}/></span>
        <span><small>{party.abbreviation} · {party.classification}</small><strong>{partyLabel(party)}</strong></span><ArrowUpRight size={16}/>
      </Link>
      <button
        className="placard-flip"
        type="button"
        aria-label={"Flip " + party.name + " card"}
        aria-expanded={flipped}
        aria-controls={detailsId}
        onClick={() => setFlipped(!flipped)}
      />
      <div className="placard-inner">
        {/* FRONT: Logo & Name with generous spacing */}
        <div className="placard-front" aria-hidden={flipped}>
          <div className="placard-brass-header">
            <span className="placard-screws screw-left" />
            <span className="placard-bloc-badge">
              {party.classification || "PARLIAMENTARY PARTY"}
            </span>
            <span className="placard-screws screw-right" />
          </div>

          <div className="placard-emblem-wrap">
            <Emblem party={party} />
          </div>

          <div className="placard-nameplate">
            {party.abbreviation && <span className="placard-abbr">{party.abbreviation}</span>}
            <h3 className="placard-party-name">{partyLabel(party)}</h3>
          </div>
        </div>

        {/* BACK: Introduction & Read party brief action */}
        <div className="placard-back" id={detailsId} aria-hidden={!flipped} inert={!flipped}>
          <div className="placard-back-content">
            <div className="placard-back-header">
              <span className="placard-back-bloc">{party.classification || "National Party"}</span>
              {party.region && <span className="placard-back-region">{party.region}</span>}
            </div>

            <h4 className="placard-back-title">{party.name}</h4>

            <p className="placard-back-desc">
              {party.historyDescription ||
                party.ideology ||
                "A recognized parliamentary delegation taking a seat in the Youth Democratic Summit."}
            </p>

            {party.ideology && (
              <div className="placard-back-ideology">
                <strong>Priorities:</strong> {party.ideology}
              </div>
            )}
          </div>

          <div className="placard-back-footer">
            <Link
              to="/parties/$partyId"
              params={{ partyId: party.id }}
              viewTransition
              className="placard-brief-cta"
              aria-label={"Read party brief for " + party.name}
            >
              Read party brief <ArrowUpRight size={14} className="placard-cta-icon" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PartyList({ parties, query, onSearch }: DirectoryProps) {
  const filtered = parties.filter((party) =>
    [party.name, party.abbreviation, party.classification, party.ideology, party.region]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <section className="party-list" id="delegation-index" aria-labelledby="party-list-title">
      <div className="party-directory-header">
        <h2 id="party-list-title">Delegation index</h2>
        <label className="party-search">
          <span className="sr-only">Search parties</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search by name, region or bloc"
          />
        </label>
      </div>
      <p className="party-count">
        <span aria-live="polite">
          {filtered.length} of {parties.length} delegations
        </span>
        {filtered.length > 0 && " · Turn a card to see its brief."}
      </p>
      <div className="party-placard-grid">
        {filtered.map((party) => (
          <PartyPlacard key={party.id} party={party} />
        ))}
      </div>
      {!filtered.length && <p>No matching parties. Try another name, region or bloc.</p>}
    </section>
  );
}
