import "@/components/review/community.css";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { useEvent, usePublicRecords } from "@/components/review/event-data";

export const Route = createFileRoute("/results")({
  head: () => ({ meta: [{ title: "Selection Results & Allocations | Youth Democratic Summit" }] }),
  component: ResultsPage,
});

function ResultsPage() {
  const { data, isError } = usePublicRecords();
  const event = useEvent();
  const results: {
    id: string;
    teamName: string;
    collegeName: string;
    assignedPartyName: string | null;
  }[] = data?.results ?? [];

  return (
    <ReviewShell>
      <PageIntro
        label="Official selection"
        title={
          <>
            Results & <em>allocations.</em>
          </>
        }
        description="Find the teams selected by the organising committee and their published party assignments."
      />
      <div className="summit-width summit-content">
        {data?.resultsReleased ? (
          <>
            <h2>Selected teams</h2>
            {results.length ? (
              <ul className="result-roll">
                {results.map((team) => (
                  <li key={team.id}>
                    <div>
                      <h3>{team.teamName}</h3>
                      <p>{team.collegeName}</p>
                    </div>
                    <div>
                      <p className="summit-label">Selected</p>
                      <p>{team.assignedPartyName || "Party allocation pending"}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="summit-empty">The results release contains no published teams.</p>
            )}
          </>
        ) : (
          <section className="summit-empty result-notice">
            <h2>
              {isError ? "Results are temporarily unavailable" : "Results have not been published"}
            </h2>
            <p>
              {event.postponed
                ? "The original October results date no longer applies. NSS MJCET will publish selection results and party allocations here when available."
                : "Selection decisions and party allocations will appear here when the organising committee publishes them."}
            </p>
            <Link to="/register" className="summit-text-link">
              Check registration status
            </Link>
          </section>
        )}
      </div>
    </ReviewShell>
  );
}
