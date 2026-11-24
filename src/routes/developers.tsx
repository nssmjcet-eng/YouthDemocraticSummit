import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Code2, Cpu, Github, Linkedin, Terminal } from "lucide-react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { developerSnapshot } from "@/config/published-community";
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

function DeveloperConsoleCard({ credit }: { credit: Credit }) {
  const initials = credit.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return (
    <div className="dev-architect-card">
      <div className="dev-architect-glow" aria-hidden="true" />
      
      {/* Top Console Bar */}
      <div className="dev-architect-topbar">
        <div className="dev-sys-status">
          <span className="dev-status-indicator" />
          <span className="dev-sys-label">SYSTEM ARCHITECT // NSS MJCET</span>
        </div>
        <div className="dev-spec-code">
          <Terminal size={14} className="inline-icon" />
          <span>v2.6.0</span>
        </div>
      </div>

      {/* Profile & Identity Section */}
      <div className="dev-architect-identity">
        <div className="dev-avatar-frame">
          {credit.photoId ? (
            <img
              src={`/api/images/${credit.photoId}`}
              alt={credit.name}
              className="dev-avatar-photo"
              width={96}
              height={96}
            />
          ) : (
            <div className="dev-avatar-initials">
              <span>{initials}</span>
            </div>
          )}
        </div>

        <div className="dev-info-col">
          <span className="dev-role-badge">
            <Cpu size={12} className="inline-icon" />
            {credit.role || "Lead Platform Architect"}
          </span>
          <h3 className="dev-name">{credit.name}</h3>
          <span className="dev-affiliation">National Service Scheme · MJCET</span>
        </div>
      </div>

      {/* Blueprint & Contribution */}
      <div className="dev-contribution-box">
        <div className="dev-box-header">
          <Code2 size={13} className="inline-icon" />
          <span>ARCHITECTURE & SCOPE</span>
        </div>
        <p className="dev-contribution-text">
          {credit.contribution ||
            "Engineered the digital parliamentary chamber simulation, full-stack procedural routing, party registry, and delegate accreditation infrastructure for YDS."}
        </p>
      </div>

      {/* Tech Stack Pills */}
      <div className="dev-stack-pills">
        <span className="dev-stack-tag">React 19</span>
        <span className="dev-stack-tag">TanStack Router</span>
        <span className="dev-stack-tag">TypeScript</span>
        <span className="dev-stack-tag">Vite</span>
        <span className="dev-stack-tag">Tailwind CSS</span>
      </div>

      {/* Actions / Social Profiles */}
      <div className="dev-architect-actions">
        <a
          href={credit.githubUrl || `https://github.com/search?q=${encodeURIComponent(credit.name)}`}
          target="_blank"
          rel="noreferrer"
          className="dev-action-btn"
        >
          <Github size={15} /> GitHub Profile <ArrowUpRight size={13} />
        </a>
        <a
          href={credit.linkedinUrl || `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(credit.name)}`}
          target="_blank"
          rel="noreferrer"
          className="dev-action-btn dev-action-linkedin"
        >
          <Linkedin size={15} /> LinkedIn <ArrowUpRight size={13} />
        </a>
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
            Designed and built for <em>Parliament.</em>
          </>
        }
        description="The software engineers and architects behind the Youth Democratic Summit digital platform, procedural voting engine, and accreditation systems."
      />

      <section className="summit-content summit-width">
        <div className="dev-architects-grid">
          {credits.map((credit) => (
            <DeveloperConsoleCard key={credit.id} credit={credit} />
          ))}
        </div>

        {/* Engineering Philosophy Notice */}
        <div className="dev-philosophy-banner">
          <div className="dev-philosophy-left">
            <span className="summit-label">ENGINEERING ETHOS</span>
            <h3>Civic Technology Built by Students</h3>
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
