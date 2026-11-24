import { createFileRoute } from "@tanstack/react-router";
import { Linkedin, User } from "lucide-react";
import { ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { organiserSnapshot } from "@/config/published-community";
import { NSS_CONFIG } from "@/config/nss";
import "@/components/review/community.css";

export const Route = createFileRoute("/organisers")({
  head: () => ({ meta: [{ title: "Organising Committee | Youth Democratic Summit" }] }),
  component: Organisers,
});

type Organiser = {
  id: string;
  name: string;
  designation: string;
  photoId: string | null;
  linkedinUrl?: string | null;
};

function PersonCard({ person }: { person: Organiser }) {
  const isSnapshot = person.photoId === organiserSnapshot.photoId;
  const photoSrc = person.photoId
    ? isSnapshot
      ? `/published-material/${person.photoId}.webp`
      : `/api/images/${person.photoId}`
    : null;

  const initials = person.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return (
    <div className="organiser-portrait-card">
      <div className="organiser-portrait-media">
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={person.name}
            className="organiser-portrait-img"
            width={240}
            height={320}
          />
        ) : (
          <div className="organiser-portrait-fallback">
            <span className="fallback-initials">{initials}</span>
            <User size={32} className="fallback-icon" />
          </div>
        )}
      </div>

      <div className="organiser-portrait-overlay">
        <div className="organiser-overlay-text">
          <span className="organiser-overlay-role">{person.designation}</span>
          <h3 className="organiser-overlay-name">{person.name}</h3>
        </div>
        <a
          href={person.linkedinUrl || `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(person.name)}`}
          target="_blank"
          rel="noreferrer"
          className="organiser-linkedin-btn"
          aria-label={`${person.name} LinkedIn Profile`}
        >
          <Linkedin size={14} />
        </a>
      </div>
    </div>
  );
}

export function Organisers() {
  const { data } = usePublicRecords();

  // Exactly 5 organisers for Summit Directorate
  const defaultOrganisers: Organiser[] = [
    { ...organiserSnapshot, id: "ayan" },
    { id: "dir-2", name: "Organiser 02", designation: "Summit Convener · NSS MJCET", photoId: null },
    { id: "dir-3", name: "Organiser 03", designation: "Secretary General · NSS MJCET", photoId: null },
    { id: "dir-4", name: "Organiser 04", designation: "Director General · NSS MJCET", photoId: null },
    { id: "dir-5", name: "Organiser 05", designation: "Head of Operations · NSS MJCET", photoId: null },
  ];

  // Exactly 13 co-organisers for Organising Committee
  const defaultCoOrganisers: Organiser[] = Array.from({ length: 13 }, (_, i) => ({
    id: `co-placeholder-${i + 1}`,
    name: `Co-Organiser ${String(i + 1).padStart(2, "0")}`,
    designation: "Organising Committee · NSS MJCET",
    photoId: null,
  }));

  const organisers: Organiser[] = data?.organisers?.length ? data.organisers : defaultOrganisers;
  const coOrganisers: Organiser[] = data?.coOrganisers?.length ? data.coOrganisers : defaultCoOrganisers;

  return (
    <ReviewShell name="organisers-page">
      {/* NSS MJCET Introduction with Official NSS Logo */}
      <section className="nss-about-section">
        <div className="summit-width nss-about-inner">
          <div className="nss-about-emblem">
            <img
              src="/nss-mjcet-official.png"
              alt="NSS MJCET Official Logo"
              width={100}
              height={100}
              className="nss-emblem-img"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/nss-logo.png";
              }}
            />
          </div>
          <div className="nss-about-text">
            <span className="summit-label">Presenting Institution</span>
            <h1 className="nss-about-title">{NSS_CONFIG.title}</h1>
            <p className="nss-about-desc">{NSS_CONFIG.description[0]}</p>
            {NSS_CONFIG.description[1] && (
              <p className="nss-about-desc">{NSS_CONFIG.description[1]}</p>
            )}
            <a
              href={NSS_CONFIG.websiteUrl}
              className="summit-text-link nss-about-link"
              target="_blank"
              rel="noreferrer"
            >
              Visit NSS MJCET Official Portal →
            </a>
          </div>
        </div>
      </section>

      {/* 5 Organisers - Summit Directorate */}
      <section className="summit-content summit-width">
        <div className="organiser-section-header">
          <span className="summit-label">01 // Directorate (5 Organisers)</span>
          <h2>Summit Directorate</h2>
          <p className="organiser-section-desc">
            The student leaders steering the Youth Democratic Summit.
          </p>
        </div>
        <div className="organiser-portrait-grid">
          {organisers.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>

        {/* 13 Co-Organisers - Organising Committee */}
        <div className="organiser-section-header" style={{ marginTop: "4rem" }}>
          <span className="summit-label">02 // Committee (13 Co-Organisers)</span>
          <h2>Organising Committee</h2>
          <p className="organiser-section-desc">
            The dedicated committee members powering every aspect of the summit.
          </p>
        </div>
        <div className="organiser-portrait-grid organiser-secondary-grid">
          {coOrganisers.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      </section>
    </ReviewShell>
  );
}
