import { YDS_CONFIG } from "@/config/yds";
import { CommitteeGallery } from "@/components/review/CommitteeGallery";
import { createFileRoute } from "@tanstack/react-router";
import { Instagram, Linkedin } from "lucide-react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { organiserSnapshot } from "@/config/published-community";
import { NssEmblem } from "@/components/review/NssEmblem";
import { NSS_CONFIG } from "@/config/nss";
import "@/components/review/community.css";

export const Route = createFileRoute("/organisers")({
  head: () => ({ meta: [{ title: "Organising Committee | Youth Democratic Summit" }] }),
  component: Organisers,
});

export function Organisers() {
  const { data, isPending, isError, refetch } = usePublicRecords();

  const organisers = data?.organisers ?? [organiserSnapshot];
  const coOrganisers = data?.coOrganisers ?? [];
  return (
    <ReviewShell name="organisers-page">
      <PageIntro
        label="NSS MJCET"
        title={
          <>
            Organising <em>committee.</em>
          </>
        }
        description={NSS_CONFIG.description[0]}
      ></PageIntro>
      <section className="nss-feature summit-width">
        <div className="nss-lockup">
          <figure className="nss-motto">
            <figcaption>NSS motto</figcaption>
            <blockquote>{NSS_CONFIG.motto}</blockquote>
          </figure>
          <div className="nss-identity">
            <NssEmblem />
            <nav className="unit-social" aria-label="NSS MJCET social profiles">
              <a
                href="https://www.instagram.com/nss_mjcet/"
                aria-label="NSS MJCET Instagram"
                target="_blank"
                rel="noreferrer"
              >
                <Instagram />
              </a>
              <a
                href="https://www.linkedin.com/company/nss-mjcet"
                aria-label="NSS MJCET LinkedIn"
                target="_blank"
                rel="noreferrer"
              >
                <Linkedin />
              </a>
              <a
                href={YDS_CONFIG.mediumUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="NSS MJCET on Medium"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z" />
                </svg>
              </a>
            </nav>
          </div>
        </div>
        <div>
          <p className="folio-label">The organising unit</p>
          <h2>National Service Scheme</h2>
          <p>
            At MJCET, NSS gives students a way to work with the community beyond the classroom.
            Volunteers take part in educational programmes, social campaigns and community service
            projects.
          </p>
          <h3>From service to civic participation</h3>
          <p>
            The chapter also creates opportunities for students to lead. At the Youth Democratic
            Summit, delegates research issues, debate proposals and practise making decisions
            together.
          </p>
          <a href={NSS_CONFIG.websiteUrl} className="summit-text-link">
            Explore NSS MJCET and its activities ↗
          </a>
        </div>
      </section>
      <section
        className="directorate summit-width"
        id="directorate"
        aria-labelledby="directorate-heading"
      >
        <header className="collection-intro">
          <h2 id="directorate-heading">The People Behind the Parliament</h2>
          <p>Meet the team bringing the Youth Democratic Summit to life.</p>
        </header>
        {isPending ? (
          <p role="status">Loading committee profiles…</p>
        ) : (
          <>
            {isError && !data && (
              <p className="committee-offline" role="status">
                The live directory is unavailable. Showing the archived organiser profile.{" "}
                <button type="button" onClick={() => void refetch()}>
                  Retry live directory
                </button>
              </p>
            )}
            <CommitteeGallery organisers={organisers} coOrganisers={coOrganisers} />
          </>
        )}
      </section>
    </ReviewShell>
  );
}
