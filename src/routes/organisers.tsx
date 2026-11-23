import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Mail, Users } from "lucide-react";
import { PageIntro, ReviewShell } from "@/components/review/ReviewShell";
import { usePublicRecords } from "@/components/review/event-data";
import { organiserSnapshot } from "@/config/published-community";
import "@/components/review/community.css";

export const Route = createFileRoute("/organisers")({
  head: () => ({ meta: [{ title: "Organising Committee | Youth Democratic Summit" }] }),
  component: Organisers,
});

type Organiser = {
  id: string;
  name: string;
  designation: string;
  department?: string;
  description?: string;
  photoId: string | null;
  linkedinUrl: string | null;
};

export function Organisers() {
  const { data } = usePublicRecords();
  const rawOrganisers = data ? [...data.organisers, ...data.coOrganisers] : [organiserSnapshot];

  // Grouped editorial leadership committee
  const leadership: Organiser[] = [
    {
      id: rawOrganisers[0]?.id || "ayan",
      name: rawOrganisers[0]?.name || "Ayan Hyder",
      designation: rawOrganisers[0]?.designation || "President, NSS MJCET",
      department: "Summit Leadership & General Oversight",
      description:
        "Directs the Youth Democratic Summit and heads the National Service Scheme student unit at MJCET, stewarding institutional collaborations and parliamentary simulation standards.",
      photoId: rawOrganisers[0]?.photoId || organiserSnapshot.photoId,
      linkedinUrl: rawOrganisers[0]?.linkedinUrl || null,
    },
  ];

  const committees = [
    {
      title: "Parliamentary Secretariat",
      role: "Legislative Research & Procedure",
      description:
        "Drafts mock national legislation, oversees parliamentary rules of procedure, and moderates floor debates across Lok Sabha and Rajya Sabha chambers.",
    },
    {
      title: "Delegate Affairs & Accreditation",
      role: "Admissions & Allotment",
      description:
        "Manages multi-round team selection, institution verifications, party allocations, and delegate credential distribution.",
    },
    {
      title: "Logistics & Chamber Operations",
      role: "Venue & Infrastructure",
      description:
        "Coordinates chamber seating, voting systems, audio-visual broadcasting, and summit floor protocol at Muffakham Jah College campus.",
    },
  ];

  return (
    <ReviewShell name="organisers-page">
      <PageIntro
        label="NSS MJCET"
        title={
          <>
            The organising <em>committee.</em>
          </>
        }
        description="The student leadership and committees of the National Service Scheme at Muffakham Jah College of Engineering and Technology."
      />

      <section className="summit-width summit-content" aria-label="Organising Committee">
        <div className="editorial-section-header">
          <span className="summit-label">01 // LEADERSHIP</span>
          <h2>Summit Directorate</h2>
        </div>

        <div className="editorial-cards-grid">
          {leadership.map((person) => (
            <div key={person.id} className="editorial-portrait-card">
              <div className="editorial-card-media">
                {person.photoId ? (
                  <img
                    width={360}
                    height={420}
                    alt={person.name}
                    src={
                      person.photoId === organiserSnapshot.photoId
                        ? `/published-material/${person.photoId}.webp`
                        : `/api/images/${person.photoId}`
                    }
                    className="editorial-photo"
                  />
                ) : (
                  <div className="editorial-photo-fallback">
                    <Users size={48} aria-hidden="true" />
                  </div>
                )}
                <div className="editorial-badge-pill">{person.designation}</div>
              </div>

              <div className="editorial-card-info">
                <span className="editorial-dept-tag">{person.department}</span>
                <h3 className="editorial-name">{person.name}</h3>
                <p className="editorial-bio">{person.description}</p>
                {person.linkedinUrl && (
                  <a
                    className="summit-text-link editorial-social"
                    href={person.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Connect on LinkedIn <ArrowUpRight size={14} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Committee Divisions */}
        <div className="editorial-section-header" style={{ marginTop: "4rem" }}>
          <span className="summit-label">02 // COMMITTEES</span>
          <h2>Organising Divisions</h2>
        </div>

        <div className="committee-divisions-grid">
          {committees.map((comm) => (
            <div key={comm.title} className="committee-division-card">
              <span className="division-badge">{comm.role}</span>
              <h3 className="division-title">{comm.title}</h3>
              <p className="division-desc">{comm.description}</p>
            </div>
          ))}
        </div>

        {/* Inquiries Callout */}
        <div className="summit-empty committee-contact-box" style={{ marginTop: "3.5rem" }}>
          <div className="contact-box-left">
            <span className="summit-label">DIRECT ENQUIRIES</span>
            <h3>Delegate & Institutional Coordination</h3>
            <p>
              For queries concerning delegation invitations, collegiate approvals, or summit procedure,
              reach out directly to the NSS MJCET Secretariat.
            </p>
          </div>
          <div className="contact-box-right">
            <a className="summit-button summit-button-gold" href="mailto:nssmjcet@mjcollege.ac.in">
              <Mail size={16} style={{ marginRight: "0.5rem" }} /> Email the Secretariat
            </a>
          </div>
        </div>
      </section>
    </ReviewShell>
  );
}
