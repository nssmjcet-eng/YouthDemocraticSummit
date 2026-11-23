import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Landmark, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { partyImage, partyLabel, type Party } from "./party-data";
import "./parties.css";

export function Emblem({ party }: { party: Party }) {
  const [failed, setFailed] = useState(false);
  const src = partyImage(party);
  return src && !failed ? (
    <img src={src} width="120" height="120" alt={`${party.name} emblem`} onError={() => setFailed(true)} />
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
  const [touchFlipped, setTouchFlipped] = useState(false);

  const handleCardClick = (e: React.MouseEvent) => {
    // If on a touch device, first tap flips, second tap on link navigates
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch && !touchFlipped) {
      e.preventDefault();
      setTouchFlipped(true);
    }
  };

  return (
    <div
      className={`party-placard ${touchFlipped ? "is-touch-flipped" : ""}`}
      tabIndex={0}
      role="region"
      aria-label={`${party.name} placard`}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          setTouchFlipped((prev) => !prev);
        }
      }}
    >
      <div className="placard-inner">
        {/* FRONT: Logo & Name with generous spacing */}
        <div className="placard-front">
          <div className="placard-brass-header">
            <span className="placard-screws screw-left" />
            <span className="placard-bloc-badge">{party.classification || "PARLIAMENTARY PARTY"}</span>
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
        <div className="placard-back">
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
              onClick={(e) => e.stopPropagation()}
            >
              Read party brief <ArrowUpRight size={14} className="placard-cta-icon" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PartyList({ parties, query, onSearch }: DirectoryProps) {
  // Preserve scroll position on return
  useEffect(() => {
    const savedScroll = sessionStorage.getItem("yds-parties-scroll");
    if (savedScroll) {
      window.scrollTo(0, parseInt(savedScroll, 10));
      sessionStorage.removeItem("yds-parties-scroll");
    }

    const onScroll = () => {
      sessionStorage.setItem("yds-parties-scroll", window.scrollY.toString());
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filtered = parties.filter((party) =>
    [party.name, party.abbreviation, party.classification, party.ideology, party.region]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <section className="party-list" aria-labelledby="party-list-title">
      <div className="party-directory-header">
        <div>
          <h2 id="party-list-title">The 25 Parliamentary Parties</h2>
          <p className="party-directory-subtitle">
            Parliamentary desk placards representing accredited summit delegations. Hover or tap to flip.
          </p>
        </div>

        <label className="party-search">
          <span className="sr-only">Search parties</span>
          <span className="party-search-box">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search name, abbreviation or bloc..."
            />
          </span>
        </label>
      </div>

      <p className="party-count" aria-live="polite">
        Showing {filtered.length} of {parties.length} delegations
      </p>

      <div className="party-placard-grid">
        {filtered.map((party) => (
          <PartyPlacard key={party.id} party={party} />
        ))}
      </div>
    </section>
  );
}
