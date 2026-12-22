import {displayDate} from '@/config/official-event';
import { YDS_CONFIG } from "@/config/yds";
import { useState } from "react";
import { Award, ClipboardList, Search } from "lucide-react";

import "@/components/review/community.css";
import "@/components/review/selection-bulletin.css";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ReviewShell } from "@/components/review/ReviewShell";
import { useEvent, usePublication } from "@/components/review/event-data";

export const Route = createFileRoute("/results")({
  validateSearch: (search: Record<string, unknown>): { demo?: boolean } =>
    search['demo'] === true || search['demo'] === "true" ? { demo: true } : {},
  head: () => ({ meta: [{ title: "Selection Results & Allocations | Youth Democratic Summit" }] }),
  component: ResultsPage,
});

type Team = {
  id: string;
  teamName: string;
  leaderName?: string;
  collegeName: string;
  memberNames?: string[];
  selection?: "shortlisted" | "waitlisted" | "finalist";
  assignedPartyName: string | null;
};

const demoTeams: Team[] = [
  "Deccan Assembly|Aisha",
  "Amber Forum|Rohan",
  "Ashoka Union|Sana",
  "Banyan Council|Arjun",
  "Blue Chamber|Neha",
  "Bridge Assembly|Aarav",
  "Cedar Forum|Kabir",
  "Civic Circle|Isha",
  "Confluence|Tanvi",
  "Constitution Club|Dev",
  "Coral Council|Naina",
  "Delta Union|Rehan",
  "Eastern Assembly|Tara",
  "Horizon Forum|Aman",
  "Indigo Council|Diya",
  "Jade Assembly|Sahil",
  "Lake Union|Ira",
  "Meridian Forum|Adil",
  "Monsoon Council|Leela",
  "North Assembly|Vikram",
  "People’s Circle|Pari",
  "River Forum|Zayn",
  "Silver Union|Ria",
  "Summit Assembly|Anaya",
  "Unity Council|Kiran",
  "Charminar Forum|Meera",
  "City Assembly|Simran",
  "Garden Council|Anil",
  "Lotus Union|Zoya",
  "West Forum|Nikhil",
].map((entry, index) => {
  const [teamName = "", leaderName = ""] = entry.split("|");
  return {
    id: `demo-${index + 1}`,
    teamName,
    leaderName,
    collegeName: "Demo Institute of Technology",
    selection: index < 25 ? "shortlisted" : "waitlisted",
    assignedPartyName: null,
  };
});

function ResultsPage() {
  const search = Route.useSearch();
  const demo = import.meta.env.DEV && search.demo === true;
  const { data, isError, isPending } = usePublication();
  const event = useEvent();
  const [query, setQuery] = useState("");
  const released = demo || data?.resultsReleased;
  const stage = demo ? "shortlist" : data?.resultStage;
  const results: Team[] = demo ? demoTeams : (data?.results ?? []);
  const final = stage === "final";
  const term = query.trim().toLowerCase();
  const groups = final ? ["finalist"] : ["shortlisted", "waitlisted"];
  const selectionOf = (team: Team) => team.selection ?? (final ? "finalist" : "shortlisted");
  const searchable = results.filter((team) =>
    [
      team.teamName,
      team.leaderName,
      team.collegeName,
      ...(team.memberNames ?? []),
      final ? team.assignedPartyName : null,
    ].some((value) => value?.toLowerCase().includes(term)),
  );

  return (
    <ReviewShell name="results-page">
      <header className="declaration-head">
        <div className="summit-width">
          <span className="folio-label">
            {demo
              ? "Demo results · Fictional teams"
              : "Office of the organising committee · YDS 2026"}
          </span>
          <h1>
            {!demo && data?.awards.length ? <>Parliamentary <em>honours.</em></> : released ? (
              stage === "shortlist" ? (
                <>
                  Delegation <em>shortlist.</em>
                </>
              ) : (
                <>
                  The final <em>roll.</em>
                </>
              )
            ) : (
              <>
                Selection <em>bulletin.</em>
              </>
            )}
          </h1>
          <p>
            {!demo && data?.awards.length ? "Award recipients and delegation selections for the Youth Democratic Summit." : released
              ? stage === "shortlist"
                ? "Find your delegation below. The organising committee will confirm finalists and publish party allocations in the final roll."
                : "The delegations selected for the Youth Parliament."
              : "The shortlist, waitlist and final parliamentary roll will be announced here."}
          </p>
        </div>
      </header>
      <div className="summit-width summit-content">
        {!demo && !!data?.awards.length && (
          <section className="published-awards" aria-labelledby="awards-title">
            <header><Award aria-hidden="true" /><h2 id="awards-title">Parliamentary awards</h2></header>
            <div className="award-roll">
              {data.awards.map((award) => (
                <article key={award.category}>
                  <h3>{award.category}</h3>
                  <ol>{[...award.nominees].sort((a,b)=>a.rank-b.rank).map(n=>(
                    <li key={n.rank+"-"+n.fullName}>{n.photoId ? <img className="award-portrait" src={`/api/images/${n.photoId}`} alt="" loading="lazy"/> : <span className="award-monogram" aria-hidden="true">{n.fullName.split(/\s+/).slice(0,2).map(word=>word[0]).join("")}</span>}<div><small>Rank {n.rank}</small><strong>{n.fullName}</strong></div></li>
                  ))}</ol>
                </article>
              ))}
            </div>
          </section>
        )}
        {released ? (
          <>
            <div className="bulletin-tools">
              <div>
                <label htmlFor="delegation-lookup">Find your delegation</label>
                <div className="bulletin-input">
                  <Search size={19} aria-hidden="true" />
                  <input
                    id="delegation-lookup"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      final ? "Team, leader, college or party" : "Team, leader or college"
                    }
                  />
                </div>
              </div>
              <nav aria-label="Published lists">
                {groups.map((group) => (
                  <a href={`#list-${group}`} key={group}>
                    {group === "finalist"
                      ? "Finalists"
                      : group === "shortlisted"
                        ? "Shortlist"
                        : "Waitlist"}{" "}
                    <b>{results.filter((t) => selectionOf(t) === group).length}</b> ↓
                  </a>
                ))}
              </nav>
            </div>
            {term && (
              <p className="bulletin-feedback" role="status">
                {searchable.length} matching{" "}
                {searchable.length === 1 ? "delegation" : "delegations"}{" "}
                <button onClick={() => setQuery("")}>Clear search</button>
              </p>
            )}
            <div className="bulletin-columns">
              {groups.map((group) => {
                const teams = searchable.filter((team) => selectionOf(team) === group);
                return (
                  <section
                    key={group}
                    id={`list-${group}`}
                    className="bulletin-list"
                    data-selection={group}
                  >
                    <div className="bulletin-heading">
                      <h2>
                        {final
                          ? "Finalists"
                          : group === "shortlisted"
                            ? "Shortlisted teams"
                            : "Waitlisted teams"}
                      </h2>
                      <span>{String(teams.length).padStart(2, "0")}</span>
                    </div>
                    {teams.length ? (
                      <ul>
                        {teams.map((team) => (
                          <li key={team.id}>
                            <div className="bulletin-team">
                              <h3>{team.teamName}</h3>
                              {team.collegeName && <p>{team.collegeName}</p>}
                            </div>
                            <p className="bulletin-leader">
                              <small>Team leader</small>
                              {team.leaderName || team.memberNames?.[0] || "Unavailable"}
                            </p>
                            {final && (
                              <p className="bulletin-party">
                                <small>Allocated party</small>
                                {team.assignedPartyName || "Allocation pending"}
                              </p>
                            )}
                            {Boolean(team.memberNames?.length) && (
                              <details>
                                <summary>Delegation members</summary>
                                <p>{team.memberNames?.join(" · ")}</p>
                              </details>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="bulletin-empty">
                        {term
                          ? "No matching teams in this list."
                          : "No delegations published in this list."}
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        ) : (
          <section className="summit-empty result-notice">
            <ClipboardList className="notice-icon" aria-hidden="true" />
            <div>
              <h2>
                {isPending
                  ? "Checking for published results…"
                  : isError
                    ? "Results are temporarily unavailable"
                    : "Results will be released soon"}
              </h2>
              <p>
                {event.postponed
                  ? "The event schedule is under review. NSS MJCET will publish selection results and party allocations here when available."
                  : `Results are scheduled for ${displayDate(event.info.resultsAt)}. The organising committee will publish the lists here.`}
              </p>
              <Link to="/register" className="summit-text-link">
                Check registration status
              </Link>
            </div>
          </section>
        )}

      </div>
    </ReviewShell>
  );
}
