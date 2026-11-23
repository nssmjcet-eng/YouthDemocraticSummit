import { createFileRoute } from "@tanstack/react-router";
import { Landmark } from "lucide-react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { NSS_CONFIG } from "@/config/nss";
import "@/components/review/community.css";

export const Route = createFileRoute("/sponsors")({
  head: () => ({
    meta: [{ title: "Sponsors & Institutional Partners | Youth Democratic Summit" }],
  }),
  component: Sponsors,
});

type Sponsor = {
  id: string;
  name: string;
  category: string;
  logoId: string | null;
  websiteUrl: string | null;
};

function Sponsors() {
  const { data } = usePublicRecords();
  const sponsors: Sponsor[] = data?.sponsors ?? [];
  return (
    <ReviewShell>
      <PageIntro
        label="Institutions & sponsors"
        title={
          <>
            Supporting <em>the summit.</em>
          </>
        }
        description="The host institution, organising chapter and published partners behind YDS."
      />
      <section className="summit-width summit-content">
        <h2>Institutional partners</h2>
        <div className="partner-roll">
          <article>
            <Landmark aria-hidden="true" />
            <p className="summit-label">Host institution</p>
            <h3>MJCET Hyderabad</h3>
          </article>
          <article>
            <img src="/nss-mjcet-official.png" alt="" width="96" height="96" />
            <p className="summit-label">Organising unit</p>
            <h3>
              <a className="summit-text-link" href={NSS_CONFIG.websiteUrl}>
                NSS MJCET Chapter
              </a>
            </h3>
          </article>
        </div>
        <h2 className="partner-heading">Sponsors</h2>
        {sponsors.length ? (
          <div className="partner-roll">
            {sponsors.map((sponsor) => (
              <article key={sponsor.id}>
                {sponsor.logoId && (
                  <img src={`/api/images/${sponsor.logoId}`} alt="" width="96" height="96" />
                )}
                <p className="summit-label">{sponsor.category}</p>
                <h3>
                  {sponsor.websiteUrl ? (
                    <a href={sponsor.websiteUrl} className="summit-text-link">
                      {sponsor.name}
                    </a>
                  ) : (
                    sponsor.name
                  )}
                </h3>
              </article>
            ))}
          </div>
        ) : (
          <p className="summit-empty">Additional sponsors have yet to be announced.</p>
        )}
      </section>
    </ReviewShell>
  );
}
