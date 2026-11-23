import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Github, Linkedin, QrCode } from "lucide-react";
import { useState } from "react";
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

function DeveloperBadge({ credit }: { credit: Credit }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const initials = credit.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return (
    <div
      className={`developer-pass-wrap ${isFlipped ? "is-flipped" : ""}`}
      tabIndex={0}
      role="region"
      aria-label={`${credit.name} accreditation pass`}
      onClick={() => setIsFlipped((prev) => !prev)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setIsFlipped((prev) => !prev);
        }
      }}
    >
      {/* Lanyard & Clip Fixture */}
      <div className="badge-lanyard" aria-hidden="true">
        <div className="lanyard-ribbon" />
        <div className="lanyard-clip" />
        <div className="badge-slot" />
      </div>

      {/* 3D Badge Body */}
      <div className="badge-card-inner">
        {/* FRONT FACE */}
        <div className="badge-face badge-front">
          <div className="badge-header">
            <span className="badge-org">NSS MJCET · PLATFORM</span>
            <span className="badge-tag">OFFICIAL ACCREDITATION</span>
          </div>

          <div className="badge-photo-container">
            <div className="badge-watermark" aria-hidden="true">{initials}</div>
            {credit.photoId ? (
              <img
                src={`/api/images/${credit.photoId}`}
                alt={credit.name}
                className="badge-photo"
                width={160}
                height={160}
              />
            ) : (
              <div className="badge-photo-fallback" aria-hidden="true">{initials}</div>
            )}
          </div>

          <div className="badge-id-info">
            <span className="badge-role-pill">{credit.role || "Platform Developer"}</span>
            <h3 className="badge-name">{credit.name}</h3>
            <span className="badge-serial">ID: YDS-DEV-{(credit.id || "00").slice(0, 6).toUpperCase()}</span>
          </div>

          <div className="badge-footer">
            <div className="badge-barcode" aria-hidden="true">
              <span /><span /><span /><span /><span /><span /><span /><span /><span />
            </div>
            <span className="badge-flip-hint">Hover / Tap to flip</span>
          </div>
        </div>

        {/* BACK FACE */}
        <div className="badge-face badge-back">
          <div className="badge-header">
            <span className="badge-org">ENGINEERING DOSSIER</span>
            <span className="badge-tag">SECURITY CLEARANCE</span>
          </div>

          <div className="badge-back-body">
            <h4 className="badge-back-name">{credit.name}</h4>
            <p className="badge-back-role">{credit.role || "Platform Developer"}</p>

            <div className="badge-contribution-box">
              <span className="badge-section-label">TECHNICAL CONTRIBUTION</span>
              <p className="badge-contribution-text">
                {credit.contribution ||
                  "Architected the digital parliamentary platform, procedural routing, and accreditation infrastructure for the Youth Democratic Summit."}
              </p>
            </div>

            <div className="badge-qr-section">
              <QrCode size={40} className="badge-qr-icon" aria-hidden="true" />
              <div className="badge-qr-text">
                <strong>VERIFIED DEVELOPER</strong>
                <small>NSS MJCET Engineering Guild</small>
              </div>
            </div>
          </div>

          <div className="badge-actions">
            <a
              href={credit.githubUrl || `https://github.com/search?q=${encodeURIComponent(credit.name)}`}
              target="_blank"
              rel="noreferrer"
              className="badge-link-btn"
              onClick={(e) => e.stopPropagation()}
            >
              <Github size={15} /> GitHub <ArrowUpRight size={13} />
            </a>
            <a
              href={credit.linkedinUrl || `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(credit.name)}`}
              target="_blank"
              rel="noreferrer"
              className="badge-link-btn"
              onClick={(e) => e.stopPropagation()}
            >
              <Linkedin size={15} /> LinkedIn <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function Developers() {
  const { data } = usePublicRecords();
  const credits: Credit[] = data?.developers ?? developerSnapshot;

  return (
    <ReviewShell name="developer-page">
      <PageIntro
        label="Platform Engineering"
        title={
          <>
            Behind the <em>platform.</em>
          </>
        }
        description="The engineers and designers who built the Youth Democratic Summit digital platform. Hover, focus, or tap any accreditation pass to inspect technical contributions."
      />
      <section className="summit-width summit-content" aria-label="Developer accreditation passes">
        <div className="developer-badge-grid">
          {credits.map((credit) => (
            <DeveloperBadge key={credit.id} credit={credit} />
          ))}
        </div>
      </section>
    </ReviewShell>
  );
}
