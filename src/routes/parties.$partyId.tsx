import histories from "@/config/party-histories.json";
import { BLOC_BRIEFINGS } from "@/config/bloc-briefings";
import { KineticText } from "@/components/review/KineticText";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { getPartyById } from "@/functions/public";
import { partySnapshot } from "@/config/party-snapshot";
import { partyLabel, partyImage } from "@/components/review/party-data";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import "@/components/review/dossier.css";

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
    retry: false,
    staleTime: 10_000,
    refetchInterval: 15_000,
    refetchOnWindowFocus: "always",
  });

  const party = data ?? archived;

  if (!party) {
    const loading = isPending;
    return (
      <ReviewShell>
        <PageIntro
          label="Party Dossier"
          title={loading ? "Opening the dossier" : "Dossier unavailable"}
          description={
            loading
              ? "Loading party information from chamber archives."
              : isError
                ? "The party register is currently unavailable."
                : "This party is missing from the published register."
          }
        >
          <Link to="/parties" className="summit-button dossier-back">
            <ArrowLeft size={16} /> Back to the parties
          </Link>
        </PageIntro>
      </ReviewShell>
    );
  }

  const priorities = party.ideology
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const storedHistory = (histories as Record<string,string>)[party.abbreviation?.trim() || ""];
  const liveHistory = data?.historyDescription?.trim();
  const history = liveHistory && liveHistory !== archived?.historyDescription
    ? liveHistory : storedHistory || party.historyDescription || archived?.historyDescription || "";
  const paragraphs = history.split(/\r?\n\s*\r?\n/).flatMap(block => {
    const prose = block.replace(/^Region:[^\n]*\n/i, "").replace(/\s+/g, " ").trim();
    if (!prose) return [];
    if (prose.length < 950) return [prose];
    const sentences = Array.from(new Intl.Segmenter("en", { granularity: "sentence" }).segment(prose), part => part.segment);
    const groups: string[] = [];
    for (let i = 0; i < sentences.length; i += 3) groups.push(sentences.slice(i, i + 3).join("").trim());
    return groups;
  });
  const bloc = BLOC_BRIEFINGS.find(entry => entry.classificationMatch === party.classification);
  const logoSrc = partyImage(party);

  return (
    <ReviewShell name="dossier-page-wrap">
      {/* Dossier Header & Identity Cover */}
      <section className="dossier-cover">
        <div className="summit-width">
          <div className="dossier-back-row">
            <Link to="/parties" className="dossier-back">
              <ArrowLeft size={16} /> Return to Parliamentary Chamber
            </Link>
          </div>

          <div className="dossier-cover-grid">
            <div className="dossier-emblem-wrap">
              {logoSrc ? (
                <img src={logoSrc} alt={`${party.name} emblem`} width={120} height={120} />
              ) : (
                <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#765437" }}>
                  {party.abbreviation || "YDS"}
                </div>
              )}
            </div>

            <div className="dossier-title-col">
              <div className="dossier-tags-row">
                <span className="dossier-bloc-badge">
                  {party.classification || "PARLIAMENTARY BLOC"}
                </span>
                {archived?.region && (
                  <span className="dossier-region-badge">{archived.region}</span>
                )}
              </div>

              <h1 className="dossier-heading"><KineticText>{partyLabel(party)}</KineticText></h1>

              <div className="dossier-meta-subtitle">
                <span>Party Abbreviation: <strong>{party.abbreviation}</strong></span>
                <span>·</span>
                <span>Chamber Status: <strong>Accredited</strong></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Dossier Content Body */}
      <div className="summit-width dossier-body-grid">
        {/* Main Column: History & Charter */}
        <section className="dossier-main-card">
          <div className="dossier-card-header">
            <span className="summit-label">HISTORICAL CHARTER & BACKGROUND</span>
            <h2>Party history</h2>
            {party.formationDate && !/^0+$/.test(party.formationDate) && (
              <span className="dossier-founded-pill">Formed {party.formationDate}</span>
            )}
          </div>

          {paragraphs.map((paragraph, index) => (
              <p key={index} className="dossier-history-prose">
                {paragraph}
              </p>
            ))}
          {bloc && <Link className="summit-text-link" to="/parties/bloc/$blocKey" params={{blocKey:bloc.key.toLowerCase()}}>Read the {bloc.abbreviation} briefing →</Link>}
        </section>

        {/* Sidebar: Platform Priorities & Delegation Allocation */}
        <aside className="dossier-sidebar">
          {/* Priorities Card */}
          <div className="dossier-side-card">
            <span className="summit-label">PARTY PLATFORM</span>
            <h3>Priorities & Focus</h3>
            {priorities?.length ? (
              <ul className="dossier-priorities-list">
                {priorities.map((item) => (
                  <li key={item} className="dossier-priority-item">
                    <span className="dossier-priority-dot" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: "#566458", fontSize: "0.9rem" }}>
                Priorities have yet to be published.
              </p>
            )}
          </div>

          {/* Allocation Card */}
          <div className="dossier-side-card">
            <span className="summit-label">SUMMIT ALLOCATION</span>
            <h3>Assigned Delegation</h3>
            <p className="dossier-allocation-status">
              {data?.resultsReleased && data.assignedTeamName
                ? data.assignedTeamName
                : "No collegiate delegation has been officially allocated to this party yet."}
            </p>
            <Link to="/results" className="dossier-allocation-btn">
              View official allotments on Results page →
            </Link>
          </div>
        </aside>
      </div>
    </ReviewShell>
  );
}
