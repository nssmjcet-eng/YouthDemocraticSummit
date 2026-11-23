import { createFileRoute } from "@tanstack/react-router";
import { Github, Linkedin } from "lucide-react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { developerSnapshot } from "@/config/published-community";
import "@/components/review/community.css";

export const Route = createFileRoute("/developers")({
  head: () => ({ meta: [{ title: "Developer Credits | Youth Democratic Summit" }] }),
  component: Developers,
});

type Credit = {
  id: string;
  name: string;
  role?: string | null;
  contribution?: string | null;
  photoId?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
};

function Developers() {
  const { data } = usePublicRecords();
  const credits: Credit[] = data?.developers ?? developerSnapshot;
  return (
    <ReviewShell name="developer-page">
      <PageIntro
        label="Website credits"
        title={
          <>
            Behind the <em>website.</em>
          </>
        }
        description="Meet the developers credited by NSS MJCET for the Youth Democratic Summit website."
      />
      <section className="summit-width summit-content" aria-label="Developer credits">
        <ul className="developer-ledger">
          {credits.map((credit) => (
            <li key={credit.id}>
              <div className="developer-portrait" aria-hidden="true">
                {credit.photoId ? (
                  <img src={`/api/images/${credit.photoId}`} alt="" width={480} height={540} />
                ) : (
                  <span>
                    {credit.name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")}
                  </span>
                )}
              </div>
              <div className="developer-caption">
                <p className="summit-label">{credit.role || "Website developer"}</p>
                <h2>{credit.name}</h2>
                {credit.contribution && <p>{credit.contribution}</p>}
                {(credit.githubUrl || credit.linkedinUrl) && (
                  <div className="developer-profiles">
                    {credit.githubUrl && (
                      <a className="summit-text-link" href={credit.githubUrl}>
                        <Github size={16} /> GitHub
                      </a>
                    )}
                    {credit.linkedinUrl && (
                      <a className="summit-text-link" href={credit.linkedinUrl}>
                        <Linkedin size={16} /> LinkedIn
                      </a>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </ReviewShell>
  );
}
