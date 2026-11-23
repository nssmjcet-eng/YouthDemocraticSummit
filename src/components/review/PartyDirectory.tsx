import { Link } from "@tanstack/react-router";
import { Landmark, Search } from "lucide-react";
import { useState } from "react";
import { partyImage, partyLabel, type Party } from "./party-data";
import "./parties.css";

export function Emblem({ party }: { party: Party }) {
  const [failed, setFailed] = useState(false);
  const src = partyImage(party);
  return src && !failed ? (
    <img src={src} width="120" height="120" alt="" onError={() => setFailed(true)} />
  ) : (
    <Landmark aria-hidden="true" />
  );
}

export type DirectoryProps = { parties: Party[]; query: string; onSearch: (query: string) => void };

export function PartyList({ parties, query, onSearch }: DirectoryProps) {
  const filtered = parties.filter((party) =>
    [party.name, party.abbreviation, party.classification, party.ideology]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <section className="party-list" aria-labelledby="party-list-title">
      <h2 id="party-list-title">Party directory</h2>
      <label className="party-search">
        <span>Search parties</span>
        <span>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Name, abbreviation or bloc"
          />
        </span>
      </label>
      <p className="party-count" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "party" : "parties"}
      </p>
      <ul>
        {filtered.map((party) => (
          <li key={party.id}>
            <Link to="/parties/$partyId" params={{ partyId: party.id }} viewTransition>
              <span className="party-list-emblem" data-party-emblem>
                <Emblem party={party} />
              </span>
              <span>
                <strong>{partyLabel(party)}</strong>
                <small>{party.classification || "Bloc to be published"}</small>
              </span>
              <span aria-hidden="true" className="party-list-action">
                Dossier
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
