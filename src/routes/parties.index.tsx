import {PartyAtlas} from '@/components/review/PartyAtlas';
import { KineticText } from "@/components/review/KineticText";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { PartyList } from "@/components/review/PartyDirectory";
import { usePublicRecords } from "@/components/review/event-data";
import { partySnapshot } from "@/config/party-snapshot";
import { BRIEFINGS_LAST_VERIFIED } from "@/config/bloc-briefings";
import { ParliamentaryBlocCards } from "@/components/review/BlocCards";

export const Route = createFileRoute("/parties/")({
  head: () => ({ meta: [{ title: "Parliamentary Parties | Youth Democratic Summit" }] }),
  validateSearch: (search: Record<string, unknown>): { q?: string; seat?: string } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"].slice(0, 100) } : {}),
    ...(typeof search["seat"] === "string" && /^[a-f0-9]{24}$/.test(search["seat"])
      ? { seat: search["seat"] }
      : {}),
  }),
  component: PartiesPage,
});

function PartiesPage() {
  const { data } = usePublicRecords();
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const searchProps = {
    query: q,
    onSearch: (q: string) =>
      void navigate({
        search: (previous) => ({ ...previous, q }),
        replace: true,
        resetScroll: false,
      }),
  };
  const parties = data?.parties ?? partySnapshot;
  return (
    <ReviewShell name="chamber-page">
      <PageIntro
        label="Parliamentary parties"
        title={
          <>
            <KineticText>Meet the</KineticText> <em><KineticText>House.</KineticText></em>
          </>
        }
        description="Each five-member delegation represents one of the fictional parties of the YDS Parliament."
      />
      <div className="summit-width summit-content">
        <section className="mb-10" aria-labelledby="bloc-cards-heading">
          <div className="mb-4">
            <span className="folio-label">Parliamentary Blocs · Verified {BRIEFINGS_LAST_VERIFIED}</span>
            <h2 id="bloc-cards-heading" className="text-2xl font-semibold text-[#1c2e22]">
              Coalition &amp; Bloc Roll Call
            </h2>
          </div>
          <ParliamentaryBlocCards parties={parties} />
        </section>
        <PartyAtlas parties={parties}/>
        <PartyList parties={parties} {...searchProps}/>
      </div>
    </ReviewShell>
  );
}
