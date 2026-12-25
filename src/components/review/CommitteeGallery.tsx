import { committeeSections } from "@/config/committee";
import { useRef, useState } from "react";
import { ArrowUpRight, Linkedin } from "lucide-react";
import { organiserSnapshot } from "@/config/published-community";
import "./directorate.css";
import { PortraitCollection } from "./PortraitCollection";

type Person = {
  id: string;
  name: string;
  designation: string;
  committeeGroup?: string;
  displayOrder?: number;
  photoId: string | null;
  linkedinUrl?: string | null;
};

function Portrait({ person }: { person: Person }) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const livePhoto = person.photoId && "/api/images/" + person.photoId;
  const archivedPhoto =
    person.photoId === organiserSnapshot.photoId
      ? "/published-material/" + person.photoId + ".webp"
      : null;
  const preferred = person.id === organiserSnapshot.id ? archivedPhoto : livePhoto;
  const src = preferred && !failed.includes(preferred) ? preferred : archivedPhoto;
  if (src && !failed.includes(src))
    return (
      <img
        src={src}
        alt={person.name}
        loading="lazy"
        draggable={false}
        onError={() => setFailed((urls) => [...urls, src])}
      />
    );
  return (
    <span className="directorate-initials" aria-hidden="true">
      {person.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")}
    </span>
  );
}

function OrganiserCard({
  member,
  index,
  onSelect,
}: {
  member: { person: Person; group: string };
  index: number;
  onSelect: () => void;
}) {
  const serial = String(index + 1).padStart(2, "0");
  const isOrganiser = member.group.toLowerCase() === "organiser";

  return (
    <li
      data-member-id={member.group + ":" + member.person.id}
      className={`organiser-card-item ${isOrganiser ? "is-directorate" : "is-committee"}`}
    >
      <button
        type="button"
        className="delegate-print"
        aria-haspopup="dialog"
        aria-label={`Open profile for ${member.person.name}, ${member.person.designation}, ${member.group}`}
        onClick={onSelect}
      >
        {/* Minimal Archival Header Strip */}
        <span className="delegate-mat-head" aria-hidden="true">
          <span className="delegate-seat-stamp">NO. {serial}</span>
          <span className="delegate-mat-rule" />
        </span>

        {/* Framed Portrait */}
        <span className="delegate-image">
          <Portrait person={member.person} />
        </span>

        {/* Floating Obsidian & Brass Nameplate */}
        <span className="delegate-plate" aria-hidden="true">
          <span className="delegate-plate-meta">
            <small>{member.person.designation}</small>
            <strong>{member.person.name}</strong>
          </span>
        </span>
      </button>

      {member.person.linkedinUrl && (
        <a
          className="delegate-linkedin"
          href={member.person.linkedinUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`LinkedIn profile for ${member.person.name}`}
        >
          <Linkedin size={14} aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

export function CommitteeGallery({
  organisers,
  coOrganisers,
}: {
  organisers: Person[];
  coOrganisers: Person[];
}) {
  const people = [
    ...organisers.map((person) => ({ person, group: person.committeeGroup || "Organiser" })),
    ...coOrganisers.map((person) => ({ person, group: person.committeeGroup || "Co-organiser" })),
  ];
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState<(typeof people)[number] | null>(null);
  const groups = Object.entries(committeeSections)
    .map(([group, heading]) => ({
      group,
      heading,
      members: people
        .filter((member) => member.group === group)
        .sort((a, b) => (a.person.displayOrder ?? 99) - (b.person.displayOrder ?? 99)),
    }))
    .filter((section) => section.members.length);
  if (!groups.length) return <p>Committee profiles will appear here when published.</p>;
  const pages = groups.flatMap((section) =>
    section.members.map((member) => ({
      id: member.group + ":" + member.person.id,
      portrait: <Portrait person={member.person} />,
    })),
  );

  return (
    <>
      <PortraitCollection pages={pages}>
        {groups.map(({ group, heading, members }) => (
          <section key={group} className="committee-section">
            <h3>{heading}</h3>
            <ul className="portrait-wall">
              {members.map((member, idx) => (
                <OrganiserCard
                  key={member.group + member.person.id}
                  member={member}
                  index={idx}
                  onSelect={() => {
                    select(member);
                    dialog.current?.showModal();
                  }}
                />
              ))}
            </ul>
          </section>
        ))}
        <p className="nss-team-credit">
          <span>Also made possible by the dedicated hands of</span>{" "}
          <a href="https://www.nssmjcet.in/team" target="_blank" rel="noreferrer">
            Team NSS MJCET <ArrowUpRight size={20} aria-hidden="true" />
          </a>
        </p>
      </PortraitCollection>
      <dialog
        className="committee-dialog"
        ref={dialog}
        aria-labelledby="committee-profile-name"
        onClose={() => select(null)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        {selected && (
          <div className="committee-profile">
            <div className="committee-portrait">
              <Portrait person={selected.person} />
            </div>
            <div className="committee-bio">
              <small>{selected.group}</small>
              <h3 id="committee-profile-name">{selected.person.name}</h3>
              <p>{selected.person.designation}</p>
              {selected.person.linkedinUrl && (
                <a href={selected.person.linkedinUrl} target="_blank" rel="noreferrer">
                  LinkedIn ↗
                </a>
              )}
            </div>
            <button
              type="button"
              className="committee-close"
              aria-label="Close profile"
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
