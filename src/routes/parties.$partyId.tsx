import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getPartyById } from "@/functions/public";
import { partySnapshot } from "@/config/party-snapshot";
import { Emblem } from "@/components/review/PartyDirectory";
import { partyLabel } from "@/components/review/party-data";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";

export const Route = createFileRoute("/parties/$partyId")({
  head: ({ params }) => ({
    meta: [
      {
        title: `${partySnapshot.find((p) => p.id === params.partyId)?.name ?? "Party Dossier"} | YDS`,
      },
    ],
  }),
  component: Dossier,
});

function Dossier() {
  const { partyId } = Route.useParams();
  const archived = partySnapshot.find((party) => party.id === partyId);
  const { data, isPending, isError } = useQuery({
    queryKey: ["party", partyId],
    queryFn: () => getPartyById({ data: { id: partyId } }),
    enabled: !import.meta.env.DEV,
    retry: false,
    staleTime: 60_000,
  });
  const party = data !== undefined ? data : archived;
  if (!party) {
    const loading = !import.meta.env.DEV && isPending;
    return (
      <ReviewShell>
        <PageIntro
          label="Party dossier"
          title={loading ? "Opening the dossier" : "Dossier unavailable"}
          description={
            loading
              ? "Loading party information."
              : isError
                ? "The party register is currently unavailable."
                : "This party is missing from the published register."
          }
        >
          <Link to="/parties" className="summit-button dossier-back">
            Back to the parties
          </Link>
        </PageIntro>
      </ReviewShell>
    );
  }
  const priorities = party.ideology
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return (
    <ReviewShell name="party-dossier">
      <section className="dossier-cover">
        <div className="summit-width">
          <Link to="/parties" className="summit-text-link dossier-back">
            Back to the parties
          </Link>
          <div className="dossier-cover-grid">
            <div className="dossier-emblem" data-party-emblem>
              <Emblem key={party.id} party={party} />
            </div>
            <div>
              <p className="summit-label">Party dossier · Fictional parliamentary simulation</p>
              <h1>{partyLabel(party)}</h1>
              <p>
                {[party.abbreviation, party.classification, archived?.region]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
        </div>
      </section>
      <div className="summit-width summit-content dossier-body">
        <section>
          <p className="summit-label">Party history</p>
          <h2>Background</h2>
          {party.formationDate && !/^0+$/.test(party.formationDate) && (
            <p className="dossier-founded">Formed {party.formationDate}</p>
          )}
          <p className="dossier-history">
            {party.historyDescription || "A party history has yet to be published."}
          </p>
          {archived && !data && (
            <a className="summit-text-link" href={`https://www.ydsnssmjcet.in/parties/${party.id}`}>
              Read the full published profile
            </a>
          )}
        </section>
        <aside>
          <section>
            <p className="summit-label">Platform</p>
            <h2>Priorities</h2>
            {priorities?.length ? (
              <ul>
                {priorities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>Priorities have yet to be published.</p>
            )}
          </section>
          <section>
            <p className="summit-label">Delegation</p>
            <h2>Summit allocation</h2>
            <p>
              {data?.resultsReleased && data.assignedTeamName
                ? data.assignedTeamName
                : "No team allocation has been published for this party."}
            </p>
            <Link to="/results" className="summit-text-link">
              View the results page
            </Link>
          </section>
        </aside>
      </div>
    </ReviewShell>
  );
}
