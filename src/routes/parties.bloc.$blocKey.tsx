import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { KineticText } from '@/components/review/KineticText';
import { PageIntro, ReviewShell } from '@/components/review/ReviewShell';
import { BLOC_BRIEFINGS, BRIEFINGS_LAST_VERIFIED } from '@/config/bloc-briefings';
import { usePublicRecords } from '@/components/review/event-data';
import { partySnapshot } from '@/config/party-snapshot';
import { partyImage, type Party } from '@/components/review/party-data';
import '@/components/review/dossier.css';

export const Route = createFileRoute('/parties/bloc/$blocKey')({
  head: ({ params }) => {
    const bloc = BLOC_BRIEFINGS.find((b) => b.key.toLowerCase() === params.blocKey.toLowerCase());
    return {
      meta: [{ title: `${bloc?.fullName ?? 'Parliamentary Bloc'} | YDS 2026` }],
    };
  },
  component: BlocDossierPage,
});

function BlocDossierPage() {
  const { blocKey } = Route.useParams();
  const { data } = usePublicRecords();
  const parties: readonly Party[] = data?.parties ?? partySnapshot;

  const bloc = BLOC_BRIEFINGS.find((b) => b.key.toLowerCase() === blocKey.toLowerCase());

  if (!bloc) {
    return (
      <ReviewShell name="dossier-page-wrap">
        <PageIntro
          label="Parliamentary Bloc"
          title="Bloc not found"
          description="The requested parliamentary bloc could not be found."
        >
          <Link to="/parties" className="summit-button dossier-back">
            <ArrowLeft size={16} /> Back to the parties
          </Link>
        </PageIntro>
      </ReviewShell>
    );
  }

  const blocParties = parties.filter((p) => {
    const c = (p.classification || '').toUpperCase();
    if (bloc.key === 'NDA') return c.includes('NDA');
    if (bloc.key === 'INDIA') return c.includes('INDIA') || c.includes('I.N.D.I.A') || c === 'INC';
    if (bloc.key === 'FEDERAL') return c.includes('FEDERAL');
    return (
      !c.includes('NDA') &&
      !c.includes('INDIA') &&
      !c.includes('I.N.D.I.A') &&
      c !== 'INC' &&
      !c.includes('FEDERAL')
    );
  });

  return (
    <ReviewShell name="dossier-page-wrap">
      <section className="dossier-cover">
        <div className="summit-width">
          <div className="dossier-back-row">
            <Link to="/parties" className="dossier-back">
              <ArrowLeft size={16} /> Return to Parliamentary Chamber
            </Link>
          </div>

          <div className="dossier-cover-grid">
            <div className="dossier-emblem-wrap">
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#765437' }}>
                {bloc.abbreviation}
              </div>
            </div>

            <div className="dossier-title-col">
              <div className="dossier-tags-row">
                <span className="dossier-bloc-badge">{bloc.parliamentaryRole}</span>
                <span className="dossier-region-badge">
                  {blocParties.length} Accredited Parties
                </span>
              </div>

              <h1 className="dossier-heading">
                <KineticText>{bloc.fullName}</KineticText>
              </h1>

              <div className="dossier-meta-subtitle">
                <span>
                  Abbreviation: <strong>{bloc.abbreviation}</strong>
                </span>
                <span>·</span>
                <span>
                  Last Verified: <strong>{BRIEFINGS_LAST_VERIFIED}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="summit-width dossier-body-grid">
        <section className="dossier-main-card">
          <div className="dossier-card-header">
            <span className="summit-label">GOVERNANCE BRIEFING &amp; RECORD</span>
            <h2>Coalition &amp; Bloc Dossier</h2>
          </div>

          <p className="dossier-history-prose">{bloc.briefingParagraph}</p>

          <p className="dossier-history-prose">
            <strong>Assessment (Strengths &amp; Shortcomings):</strong> {bloc.prosAndConsSummary}
          </p>

          <p className="dossier-history-prose" style={{ fontStyle: 'italic', color: '#526255' }}>
            {bloc.simulationNote}
          </p>

          <div style={{ marginTop: '1.5rem' }}>
            <span className="summit-label">VERIFIED SOURCES</span>
            <div className="flex flex-wrap gap-4 mt-2">
              {bloc.sources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="dossier-external-link"
                >
                  {src.label} <ExternalLink size={13} />
                </a>
              ))}
            </div>
          </div>
        </section>

        <aside className="dossier-sidebar">
          <div className="dossier-side-card">
            <span className="summit-label">CONSTITUENT PARTIES ({blocParties.length})</span>
            <h3>Member Roll Call</h3>
            <ul className="space-y-2 mt-3" style={{ listStyle: 'none', padding: 0 }}>
              {blocParties.map((party) => {
                const src = partyImage(party);
                return (
                  <li key={party.id}>
                    <Link
                      to="/parties/$partyId"
                      params={{ partyId: party.id }}
                      viewTransition
                      className="flex items-center gap-3 p-2.5 rounded border border-[#243a2d]/15 bg-white/70 hover:bg-white transition-colors"
                    >
                      {src && (
                        <img
                          src={src}
                          alt=""
                          className="w-8 h-8 object-contain shrink-0"
                          loading="lazy"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1c2e22] truncate">
                          {party.name}
                        </p>
                        <p className="text-xs font-mono text-[#73552d]">{party.abbreviation}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </ReviewShell>
  );
}
