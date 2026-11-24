import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Code2, Cpu, Github, Linkedin, Sparkles, Terminal } from "lucide-react";
import { useRef, type MouseEvent } from "react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { developerSnapshot } from "@/config/published-community";
import { KineticText } from "@/components/review/KineticText";
import "@/components/review/community.css";

export const Route = createFileRoute("/developers")({
  head: () => ({ meta: [{ title: "Platform Developers | Youth Democratic Summit" }] }),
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

function DeveloperSpotlightCard({ credit }: { credit: Credit }) {
  const cardRef = useRef<HTMLDivElement>(null);

  const initials = credit.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
  };

  return (
    <div
      ref={cardRef}
      className="dev-spotlight-card"
      onMouseMove={handleMouseMove}
    >
      {/* Dynamic Cursor Spotlight Effect */}
      <div className="dev-spotlight-glow" aria-hidden="true" />
      <div className="dev-spotlight-border" aria-hidden="true" />

      <div className="dev-card-inner">
        {/* Top Status & Guild Header */}
        <div className="dev-header-row">
          <div className="dev-guild-badge">
            <span className="dev-pulse-dot" />
            <span>NSS TECH GUILD // MJCET</span>
          </div>
          <span className="dev-version-pill">
            <Terminal size={12} className="inline-icon" /> v2.6
          </span>
        </div>

        {/* Identity & Avatar */}
        <div className="dev-identity-block">
          <div className="dev-avatar-wrap">
            {credit.photoId ? (
              <img
                src={`/api/images/${credit.photoId}`}
                alt={credit.name}
                className="dev-photo"
                width={100}
                height={100}
              />
            ) : (
              <div className="dev-fallback-monogram" aria-hidden="true">
                <span>{initials}</span>
              </div>
            )}
            <div className="dev-avatar-ring" aria-hidden="true" />
          </div>

          <div className="dev-title-block">
            <span className="dev-role-label">
              <Cpu size={13} className="inline-icon" />
              {credit.role || "Lead Platform Architect"}
            </span>
            <h3 className="dev-name-heading">
              <KineticText>{credit.name}</KineticText>
            </h3>
            <span className="dev-sub-affiliation">National Service Scheme · Muffakham Jah CET</span>
          </div>
        </div>

        {/* Technical Architecture Scope */}
        <div className="dev-scope-box">
          <div className="dev-scope-header">
            <Code2 size={13} className="inline-icon" />
            <span>SYSTEM CONTRIBUTION</span>
          </div>
          <p className="dev-scope-text">
            {credit.contribution ||
              "Architected the digital parliamentary chamber simulation, full-stack procedural routing, party registry, and delegate accreditation infrastructure for YDS."}
          </p>
        </div>

        {/* Tech Stack Pills */}
        <div className="dev-stack-tags">
          <span className="stack-pill">React 19</span>
          <span className="stack-pill">TanStack Router</span>
          <span className="stack-pill">TypeScript</span>
          <span className="stack-pill">Tailwind CSS</span>
          <span className="stack-pill">Vite</span>
        </div>

        {/* Actions Bar */}
        <div className="dev-actions-row">
          <a
            href={credit.githubUrl || `https://github.com/search?q=${encodeURIComponent(credit.name)}`}
            target="_blank"
            rel="noreferrer"
            className="dev-action-link"
          >
            <Github size={15} /> GitHub Profile <ArrowUpRight size={13} />
          </a>
          <a
            href={credit.linkedinUrl || `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(credit.name)}`}
            target="_blank"
            rel="noreferrer"
            className="dev-action-link dev-link-linkedin"
          >
            <Linkedin size={15} /> LinkedIn <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}

function Developers() {
  const { data } = usePublicRecords();
  const credits: Credit[] = data?.developers ?? developerSnapshot;

  return (
    <ReviewShell name="developers-page">
      <PageIntro
        label="Platform Developers · NSS MJCET"
        title={
          <>
            Designed and built for <KineticText as="span">Parliament.</KineticText>
          </>
        }
        description="The software engineers and architects behind the Youth Democratic Summit digital platform, procedural voting engine, and accreditation systems."
      />

      <section className="summit-content summit-width">
        <div className="dev-spotlight-grid">
          {credits.map((credit) => (
            <DeveloperSpotlightCard key={credit.id} credit={credit} />
          ))}
        </div>

        {/* Engineering Philosophy Notice */}
        <div className="dev-philosophy-banner">
          <div className="dev-philosophy-left">
            <span className="summit-label">ENGINEERING ETHOS</span>
            <h3>
              <KineticText>Civic Technology Built by Students</KineticText>
            </h3>
            <p>
              The YDS software platform is fully engineered and maintained by collegiate student developers
              at the Muffakham Jah College of Engineering & Technology, fostering open technological innovation
              in democratic procedures.
            </p>
          </div>
          <div className="dev-philosophy-right">
            <a
              href="https://github.com/nss-mjcet"
              target="_blank"
              rel="noreferrer"
              className="summit-button summit-button-gold"
            >
              Explore NSS Tech Guild →
            </a>
          </div>
        </div>
      </section>
    </ReviewShell>
  );
}
