import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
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
  photoId: string | null;
  linkedinUrl: string | null;
};

function Organisers() {
  const { data } = usePublicRecords();
  const organisers: Organiser[] = data
    ? [...data.organisers, ...data.coOrganisers]
    : [organiserSnapshot];
  return (
    <ReviewShell>
      <PageIntro
        label="NSS MJCET"
        title={
          <>
            The organising <em>committee.</em>
          </>
        }
        description="Find summit leadership by responsibility and contact NSS MJCET for event or delegate enquiries."
      />
      <section className="summit-width summit-content">
        <h2>Summit leadership</h2>
        <ul className="committee-list">
          {organisers.map((person) => (
            <li key={person.id}>
              <div className="committee-image">
                {person.photoId ? (
                  <img
                    width={240}
                    height={280}
                    alt=""
                    src={
                      person.photoId === organiserSnapshot.photoId
                        ? `/published-material/${person.photoId}.webp`
                        : `/api/images/${person.photoId}`
                    }
                  />
                ) : (
                  <Users aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="summit-label">{person.designation || "Organising committee"}</p>
                <h3>{person.name}</h3>
                {person.linkedinUrl && (
                  <a className="summit-text-link" href={person.linkedinUrl}>
                    LinkedIn
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="summit-empty committee-contact">
          <h2>Delegate enquiries</h2>
          <a className="summit-text-link" href="mailto:nssmjcet@mjcollege.ac.in">
            nssmjcet@mjcollege.ac.in
          </a>
        </div>
      </section>
    </ReviewShell>
  );
}
