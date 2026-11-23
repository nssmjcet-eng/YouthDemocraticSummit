import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { PartyList } from "@/components/review/PartyDirectory";
import { usePublicRecords } from "@/components/review/event-data";
import { partySnapshot } from "@/config/party-snapshot";

export const Route = createFileRoute("/parties/")({
  head: () => ({ meta: [{ title: "Parliamentary Parties | Youth Democratic Summit" }] }),
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"].slice(0, 100) } : {}),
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
    <ReviewShell>
      <PageIntro
        label="Parliamentary parties"
        title={
          <>
            Meet the <em>House.</em>
          </>
        }
        description="Each five-member delegation represents one of the fictional parties of the YDS Parliament."
      />
      <div className="summit-width summit-content">
        <PartyList parties={parties} {...searchProps} />
      </div>
    </ReviewShell>
  );
}
