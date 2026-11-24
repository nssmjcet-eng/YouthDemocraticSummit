import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { PartyChamber } from "@/components/review/PartyChamber";
import { usePublicRecords } from "@/components/review/event-data";
import { partySnapshot } from "@/config/party-snapshot";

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
  const { q = "", seat = "" } = Route.useSearch();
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
        <PartyChamber
          parties={parties}
          {...searchProps}
          selectedId={seat}
          onSelect={(seat) =>
            void navigate({
              search: (previous) => ({ ...previous, seat }),
              replace: true,
              resetScroll: false,
            })
          }
        />
      </div>
    </ReviewShell>
  );
}
