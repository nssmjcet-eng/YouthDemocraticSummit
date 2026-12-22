import chamber from "@/assets/parliament-chamber.jpg";
import { createFileRoute } from "@tanstack/react-router";

import { ReviewShell } from "@/components/review/ReviewShell";
import { SponsorShowcase } from "@/components/review/SponsorShowcase";
import { NSS_CONFIG } from "@/config/nss";
import "@/components/review/community.css";

export const Route = createFileRoute("/sponsors")({
  head: () => ({
    meta: [{ title: "Sponsors & Institutional Partners | Youth Democratic Summit" }],
  }),
  component: Sponsors,
});

function Sponsors() {
  return (
    <ReviewShell name="sponsors-page">
      <header className="partners-cover">
        <img src={chamber} alt="" />
        <div className="summit-width">
          <p className="folio-label">Youth Democratic Summit · Partnerships</p>
          <h1>
            Partners of
            <br />
            <em>the House.</em>
          </h1>
          <a href="mailto:nssmjcet@mjcollege.ac.in?subject=YDS%202026%20partnership">
            Contact the organising team ↗
          </a>
        </div>
      </header>
      <section className="summit-width partner-spread">
        <h2>Institutional partners</h2>
        <div className="partner-pair">
          <article>
            <img
              className="host-crest"
              src="/mjcet-crest.png"
              alt="Sultan-ul-Uloom Education Society crest"
              width="233"
              height="200"
            />
            <p className="folio-label">Host institution</p>
            <h3>MJCET</h3>
            <p>{NSS_CONFIG.institution}, Hyderabad</p>
          </article>
          <span aria-hidden="true" className="partner-amp">
            &amp;
          </span>
          <article>
            <img src="/nss-mjcet-official.png" width="144" height="144" alt="NSS MJCET emblem" />
            <p className="folio-label">Organising unit</p>
            <h3>NSS MJCET</h3>
            <a href={NSS_CONFIG.websiteUrl}>National Service Scheme ↗</a>
          </article>
        </div>
      </section>
      <section className="sponsor-roll" aria-labelledby="sponsors-title">
        <div className="summit-width">
          <h2 id="sponsors-title">Our Sponsors</h2>
          <SponsorShowcase />
        </div>
      </section>
    </ReviewShell>
  );
}
