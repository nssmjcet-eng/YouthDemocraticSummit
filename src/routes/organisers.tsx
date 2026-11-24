import { createFileRoute } from "@tanstack/react-router";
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
};

function InitialsAvatar({ name, size = 80 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  return (
    <div
      className="organiser-initials-avatar"
      style={{ width: size, height: size, fontSize: size * 0.33 }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}

function PersonCard({ person }: { person: Organiser }) {
  const isSnapshot = person.photoId === organiserSnapshot.photoId;
  const photoSrc = person.photoId
    ? isSnapshot
      ? `/published-material/${person.photoId}.webp`
      : `/api/images/${person.photoId}`
    : null;

  return (
    <div className="organiser-compact-card">
      <div className="organiser-compact-photo-wrap">
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={person.name}
            width={140}
            height={140}
            className="organiser-compact-photo"
          />
        ) : (
          <InitialsAvatar name={person.name} size={140} />
        )}
      </div>
      <div className="organiser-compact-info">
        <strong className="organiser-compact-name">{person.name}</strong>
        <span className="organiser-compact-role">{person.designation}</span>
      </div>
    </div>
  );
}

export function Organisers() {
  const { data } = usePublicRecords();

  // Build organiser lists — from live data or single snapshot placeholder
  const organisers: Organiser[] = data?.organisers?.length
    ? data.organisers
    : [{ ...organiserSnapshot, id: "ayan" }];

  const coOrganisers: Organiser[] = data?.coOrganisers?.length
    ? data.coOrganisers
    : Array.from({ length: 13 }, (_, i) => ({
        id: `co-placeholder-${i}`,
        name: "Co-Organiser",
        designation: "NSS MJCET",
        photoId: null,
      }));

  return (
    <ReviewShell name="organisers-page">
      {/* NSS MJCET Introduction */}
      <section className="nss-about-section">
        <div className="summit-width nss-about-inner">
          <div className="nss-about-emblem">
            <img
              src="/nss-logo.png"
              alt="NSS Logo"
              width={96}
              height={96}
              className="nss-emblem-img"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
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
              Visit NSS MJCET Official Portal ↗
            </a>
          </div>
        </div>
      </section>

      {/* Organisers Grid */}
      <section className="summit-content summit-width">
        <div className="organiser-section-header">
          <span className="summit-label">01 // Organisers</span>
          <h2>Summit Directorate</h2>
          <p className="organiser-section-desc">
            The student leaders steering the Youth Democratic Summit.
          </p>
        </div>
        <div className="organiser-photo-grid organisers-primary">
          {organisers.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>

        {/* Co-Organisers Grid */}
        <div className="organiser-section-header" style={{ marginTop: "4rem" }}>
          <span className="summit-label">02 // Co-Organisers</span>
          <h2>Organising Committee</h2>
          <p className="organiser-section-desc">
            The dedicated committee members powering every aspect of the summit.
          </p>
        </div>
        <div className="organiser-photo-grid organisers-secondary">
          {coOrganisers.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      </section>
    </ReviewShell>
  );
}
