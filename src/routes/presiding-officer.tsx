import "@/components/sansad/chamber.css";
import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Gavel,
  Search,
  Play,
  Pause,
  Square,
  Plus,
  Check,
  X,
  AlertTriangle,
  Vote,
  ShieldAlert,
} from 'lucide-react';
import { firebaseAuth } from '@/integrations/firebase/client';
import {
  adminSearchMps,
  chairCancelDivision,
  chairCloseDivision,
  chairControlTimer,
  chairOpenDivision,
  chairRecordConduct,
  chairResolvePointOfOrder,
  chairReviewSpeakingRequest,
  chairSetSpeaker,
  chairTransitionMotion,
  chairUpdateSession,
  chairVerifyOrDeclareDivision,
  getPresidingConsole,
} from '@/functions/sansad';
import { ReviewShell } from '@/components/review/ReviewShell';
import { SpeakerTimer } from '@/components/sansad/SpeakerTimer';
import type { BusinessType, HouseType, SessionStatus } from '@/types/sansad';
import '@/components/review/community.css';
import '@/components/sansad/sansad.css';

export const Route = createFileRoute('/presiding-officer')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Presiding Officer Console — SANSAD LIVE' }],
  }),
  component: PresidingOfficerConsolePage,
});

function PresidingOfficerConsolePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [idToken, setIdToken] = useState<string | null>(null);
  const [selectedHouse, setSelectedHouse] = useState<HouseType | undefined>(undefined);
  const [desk, setDesk] = useState<'sitting'|'voting'|'requests'>('sitting');
  const [mpQuery, setMpQuery] = useState('');
  const [speakerTopic, setSpeakerTopic] = useState('Debate on Motion');
  const [speakerDuration, setSpeakerDuration] = useState(180);
  const [sessionTopicInput, setSessionTopicInput] = useState('');
  const [feedback, setFeedback] = useState('');
  const [conductTargetId, setConductTargetId] = useState('');
  const [conductReason, setConductReason] = useState('');
  const [conductAction, setConductAction] = useState<
    'CALL_FOR_ORDER' | 'WARNING' | 'WITHDRAW_REMARKS' | 'END_SPEECH' | 'REFER_ORGANISERS' | 'SUSPEND_PROCEEDINGS'
  >('CALL_FOR_ORDER');

  useEffect(() => {
    if (!firebaseAuth) {
      setIdToken(null);
      void navigate({ to: '/sansad-live', replace:true });
      return;
    }
    return firebaseAuth.onAuthStateChanged(async (u) => {
      if (!u) {
        setIdToken(null);
        void navigate({ to: '/sansad-live', replace:true });
        return;
      }
      setIdToken(await u.getIdToken());
    });
  }, [navigate]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['presiding-console', idToken, selectedHouse],
    queryFn: async () => {
      const tok = await firebaseAuth!.currentUser!.getIdToken();
      return getPresidingConsole({ data: { idToken: tok, ...(selectedHouse ? { house: selectedHouse } : {}) } });
    },
    enabled: Boolean(idToken),
    refetchInterval: 3500,
    refetchIntervalInBackground: false,
    retry: false,
  });

  const activeHouse: HouseType = data?.house || 'LOK_SABHA';

  const { data: searchResults } = useQuery({
    queryKey: ['chair-mp-search', idToken, mpQuery, activeHouse],
    queryFn: async () => {
      const tok = await firebaseAuth!.currentUser!.getIdToken();
      return adminSearchMps({
        data: {
          idToken: tok,
          query: mpQuery,
          houseFilter: activeHouse === 'JOINT_SITTING' ? 'ALL' : activeHouse,
          limit: 12,
        },
      });
    },
    enabled: Boolean(idToken && data),
  });

  async function runAction(fn: (tok: string) => Promise<any>, okMsg: string) {
    setFeedback('');
    try {
      const tok = await firebaseAuth!.currentUser!.getIdToken();
      await fn(tok);
      setFeedback(okMsg);
      await qc.invalidateQueries({ queryKey: ['presiding-console'] });
    } catch (err: any) {
      setFeedback(String(err?.message || 'Action failed').replace(/^[A-Z_]+:\s*/, ''));
    }
  }

  if (isLoading || !idToken) {
    return (
      <ReviewShell name="chamber-page officer-page">
        <div className="summit-width summit-content sansad-parchment py-16 text-center text-sm text-[#526052]">
          Checking access…
        </div>
      </ReviewShell>
    );
  }

  if (error && /FORBIDDEN|UNAUTHORIZED/i.test(error.message)) return <Navigate to="/sansad-live" replace/>;
  if (error || !data) {
    return (
      <ReviewShell name="chamber-page officer-page">
        <div className="summit-width summit-content sansad-parchment py-16">
          <div className="sansad-glass-featured p-8 max-w-md mx-auto text-center space-y-3">
            <AlertTriangle className="mx-auto text-[#ab663b]" size={30} />
            <h1 className="text-lg font-semibold text-[#1c2e22]">Presiding Officer Access Required</h1>
            <p className="text-xs text-[#526052]">
              {String((error as any)?.message || 'You are not authorised as a Presiding Officer.').replace(
                /^[A-Z_]+:\s*/,
                ''
              )}
            </p>
          </div>
        </div>
      </ReviewShell>
    );
  }

  const deskTitle =
    activeHouse === 'RAJYA_SABHA'
      ? "The Chairman's Desk — Rajya Sabha"
      : activeHouse === 'JOINT_SITTING'
        ? 'Presiding Officer Desk — Joint Sitting'
        : "The Speaker's Desk — Lok Sabha";

  return (
    <ReviewShell name="chamber-page officer-page">
      <header className="declaration-head">
        <div className="summit-width flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="folio-label inline-flex items-center gap-1.5">
              <Gavel size={13} /> PRESIDING OFFICER CONSOLE
            </span>
            <h1>{deskTitle}</h1>
            <p>{data.officer.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pb-2">
            {data.officer.isSuperAdmin && (
              <select
                value={activeHouse}
                onChange={(e) => setSelectedHouse(e.target.value as HouseType)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#243a2d]/20 text-xs text-[#1c2e22]"
              >
                <option value="LOK_SABHA">Lok Sabha</option>
                <option value="RAJYA_SABHA">Rajya Sabha</option>
                <option value="JOINT_SITTING">Joint Sitting</option>
              </select>
            )}
            <SpeakerTimer speaker={data.session.currentSpeaker as any} serverTime={data.serverTime} />
          </div>
        </div>
      </header>

      <div className="summit-width summit-content sansad-parchment space-y-6">
        <nav aria-label="Officer desk sections" className="officer-nav">{(['sitting','voting','requests'] as const).map(key => <button key={key} type="button" aria-pressed={key === desk} onClick={() => setDesk(key)}>{{sitting:'Sitting & speakers',voting:'Voting',requests:'Requests & conduct'}[key]}</button>)}</nav>
        {feedback && (
          <div className="p-3 rounded-lg bg-[#f3efe4] border border-[#ab663b]/40 text-xs text-[#1c2e22] font-medium">
            {feedback}
          </div>
        )}

        {desk === 'sitting' && <>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="sansad-glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1c2e22]">Quorum Monitor</h2>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  data.quorum.satisfied
                    ? 'bg-[#1f5c3e]/15 border-[#1f5c3e]/35 text-[#1f5c3e]'
                    : 'bg-rose-500/15 border-rose-500/35 text-rose-800'
                }`}
              >
                {data.quorum.satisfied ? 'QUORUM SATISFIED' : 'QUORUM NOT MET'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-[#f3efe4]">
                <p className="text-[#526052]">Physically Present</p>
                <p className="text-lg font-bold text-[#1c2e22]">
                  {data.quorum.present} / {data.quorum.total}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#f3efe4]">
                <p className="text-[#526052]">Required Quorum</p>
                <p className="text-lg font-bold text-[#73552d]">{data.quorum.required}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#f3efe4]">
                <p className="text-[#526052]">Online MPs</p>
                <p className="text-sm font-semibold text-[#1f5c3e]">{data.quorum.online}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#f3efe4]">
                <p className="text-[#526052]">Absent</p>
                <p className="text-sm font-semibold text-[#526052]">{data.quorum.absent}</p>
              </div>
            </div>
            <p className="text-[11px] text-[#526052]">{data.quorum.articleRef}</p>
          </section>

          <section className="lg:col-span-2 sansad-glass-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1c2e22]">
                Session Controls · {data.session.status.replace(/_/g, ' ')}
              </h2>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['CALLED_TO_ORDER', 'Call to Order'],
                    ['IN_SESSION', 'Commence'],
                    ['ADJOURNED', 'Adjourn'],
                    ['CONCLUDED', 'Conclude'],
                  ] as [SessionStatus, string][]
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      runAction(
                        (tok) =>
                          chairUpdateSession({
                            data: { idToken: tok, house: activeHouse, status: st },
                          }),
                        `Session status set to ${label}`
                      )
                    }
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      data.session.status === st
                        ? 'bg-[#243a2d] text-[#f3efe4] border-[#243a2d] font-semibold'
                        : 'bg-white border-[#243a2d]/20 text-[#1c2e22]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <select
                value={data.session.businessType}
                onChange={(e) =>
                  runAction(
                    (tok) =>
                      chairUpdateSession({
                        data: {
                          idToken: tok,
                          house: activeHouse,
                          businessType: e.target.value as BusinessType,
                        },
                      }),
                    'Parliamentary business updated'
                  )
                }
                className="px-3 py-2 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22]"
              >
                <option value="ORIENTATION">Orientation</option>
                <option value="QUESTION_HOUR">Question Hour</option>
                <option value="ZERO_HOUR">Zero Hour</option>
                <option value="LEGISLATIVE_BUSINESS">Legislative Business</option>
                <option value="MOTION_DEBATE">Motion Debate</option>
                <option value="DIVISION">Electronic Division</option>
              </select>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={data.session.currentTopic || 'Update discussion topic…'}
                  value={sessionTopicInput}
                  onChange={(e) => setSessionTopicInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22]"
                />
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      (tok) =>
                        chairUpdateSession({
                          data: {
                            idToken: tok,
                            house: activeHouse,
                            currentTopic: sessionTopicInput,
                          },
                        }),
                      'Topic updated'
                    )
                  }
                  className="summit-button text-xs"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#243a2d]/15 text-xs">
              <span className="text-[#526052] mr-1">Speaker Timer:</span>
              <button
                type="button"
                onClick={() =>
                  runAction(
                    (tok) => chairControlTimer({ data: { idToken: tok, house: activeHouse, action: 'PAUSE' } }),
                    'Timer paused'
                  )
                }
                className="px-2.5 py-1 rounded border border-[#243a2d]/20 bg-white text-[#1c2e22] inline-flex items-center gap-1 cursor-pointer"
              >
                <Pause size={12} /> Pause
              </button>
              <button
                type="button"
                onClick={() =>
                  runAction(
                    (tok) => chairControlTimer({ data: { idToken: tok, house: activeHouse, action: 'RESUME' } }),
                    'Timer resumed'
                  )
                }
                className="px-2.5 py-1 rounded border border-[#243a2d]/20 bg-white text-[#1c2e22] inline-flex items-center gap-1 cursor-pointer"
              >
                <Play size={12} /> Resume
              </button>
              <button
                type="button"
                onClick={() =>
                  runAction(
                    (tok) =>
                      chairControlTimer({
                        data: { idToken: tok, house: activeHouse, action: 'EXTEND', extendSec: 60 },
                      }),
                    'Extended by 60s'
                  )
                }
                className="px-2.5 py-1 rounded border border-[#243a2d]/20 bg-white text-[#1c2e22] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={12} /> +60s
              </button>
              <button
                type="button"
                onClick={() =>
                  runAction(
                    (tok) => chairControlTimer({ data: { idToken: tok, house: activeHouse, action: 'END' } }),
                    'Speech ended'
                  )
                }
                className="px-2.5 py-1 rounded bg-rose-500/15 border border-rose-500/35 text-rose-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <Square size={12} /> End Speech
              </button>
            </div>
          </section>
        </div>

        <section className="sansad-glass-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#1c2e22] flex items-center gap-2">
              <Search size={16} className="text-[#73552d]" /> Instant MP Search &amp; Speaker Recognition
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              <input
                type="text"
                placeholder="Topic for speaker"
                value={speakerTopic}
                onChange={(e) => setSpeakerTopic(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22]"
              />
              <input
                type="number"
                min={30}
                max={1800}
                value={speakerDuration}
                onChange={(e) => setSpeakerDuration(Number(e.target.value))}
                className="w-24 px-3 py-1.5 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22]"
              />
            </div>
          </div>

          <input
            type="text"
            placeholder="Search by name, Participant ID (YDS-LS-001), seat, party, bloc, portfolio…"
            value={mpQuery}
            onChange={(e) => setMpQuery(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#243a2d]/20 text-sm text-[#1c2e22]"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(searchResults || []).map((mp: any) => (
              <div
                key={mp.participantId}
                className="p-3.5 rounded-lg bg-[#f3efe4] border border-[#243a2d]/15 flex flex-col justify-between gap-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1c2e22]">{mp.fullName}</p>
                    <p className="font-mono text-[#73552d]">
                      {mp.participantId} · Seat #{mp.seatNumber}
                    </p>
                    <p className="text-[#526052] mt-0.5">
                      {mp.partyName} ({mp.bloc})
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      mp.isOnline ? 'bg-[#1f5c3e]/15 text-[#1f5c3e]' : 'bg-white text-[#526052]'
                    }`}
                  >
                    {mp.isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      (tok) =>
                        chairSetSpeaker({
                          data: {
                            idToken: tok,
                            house: activeHouse,
                            participantId: mp.participantId,
                            topic: speakerTopic,
                            durationSec: speakerDuration,
                          },
                        }),
                      `Recognised ${mp.fullName}`
                    )
                  }
                  className="summit-button w-full text-xs"
                >
                  Set as Current Speaker
                </button>
              </div>
            ))}
          </div>
        </section>

        </>}
        {desk === 'voting' && <section className="sansad-glass-featured p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#1c2e22] flex items-center gap-2">
            <Vote size={16} className="text-[#73552d]" /> Electronic Division Controls
          </h2>
          {data.motions.length === 0 ? (
            <p className="text-xs text-[#526052]">Prepare a motion for {activeHouse.replaceAll('_',' ')} under Electronic Divisions in the admin panel, then submit it to the Chair.</p>
          ) : (
            <div className="space-y-3">
              {data.motions.map((m: any) => (
                <div
                  key={m.id}
                  className="p-4 rounded-lg bg-[#f3efe4] border border-[#243a2d]/15 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[#73552d] font-bold">{m.motionCode}</span> ·{' '}
                      <span className="font-semibold text-[#1c2e22] text-sm">{m.title}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#243a2d]/15 text-[#1c2e22] font-mono">
                      {m.status}
                    </span>
                  </div>
                  <p className="text-[#425644]">{m.question}</p>
                  {m.status === 'VOTING_OPEN' && (
                    <p className="text-[#1f5c3e] font-semibold">
                      Participation Progress: {m.participationCount} / {m.eligibleCount} MPs voted
                    </p>
                  )}
                  {m.tally && (
                    <p className="text-[#1c2e22] font-mono">
                      Aye: {m.tally.aye} | No: {m.tally.no} | Abstain: {m.tally.abstain} | Outcome:{' '}
                      {m.tally.outcome}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {['DRAFT', 'READY_FOR_APPROVAL'].includes(m.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) =>
                              chairTransitionMotion({
                                data: { idToken: tok, motionId: m.id, targetStatus: 'APPROVED' },
                              }),
                            'Motion approved'
                          )
                        }
                        className="px-3 py-1 rounded border border-[#243a2d]/20 bg-white text-[#1c2e22] cursor-pointer"
                      >
                        Approve Motion
                      </button>
                    )}
                    {data.officer.isSuperAdmin && ['APPROVED', 'READY_FOR_APPROVAL'].includes(m.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) => chairOpenDivision({ data: { idToken: tok, motionId: m.id } }),
                            'Electronic division opened'
                          )
                        }
                        className="px-3 py-1 rounded bg-[#1f5c3e] text-white font-semibold cursor-pointer"
                      >
                        Open Voting
                      </button>
                    )}
                    {m.status === 'VOTING_OPEN' && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) => chairCloseDivision({ data: { idToken: tok, motionId: m.id } }),
                            'Division closed'
                          )
                        }
                        className="px-3 py-1 rounded bg-[#ab663b] text-white font-semibold cursor-pointer"
                      >
                        Close Voting
                      </button>
                    )}
                    {data.officer.isSuperAdmin && ['VOTING_CLOSED', 'VERIFIED'].includes(m.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) =>
                              chairVerifyOrDeclareDivision({
                                data: { idToken: tok, motionId: m.id, action: 'DECLARE' },
                              }),
                            'Official outcome declared'
                          )
                        }
                        className="px-3 py-1 rounded bg-[#1f5c3e] text-white font-semibold cursor-pointer"
                      >
                        Declare Official Outcome
                      </button>
                    )}
                    {!['OFFICIALLY_DECLARED', 'CANCELLED', 'ARCHIVED'].includes(m.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) =>
                              chairCancelDivision({
                                data: {
                                  idToken: tok,
                                  motionId: m.id,
                                  reason: 'Cancelled by Presiding Officer',
                                },
                              }),
                            'Division cancelled'
                          )
                        }
                        className="px-3 py-1 rounded bg-rose-500/15 border border-rose-500/35 text-rose-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        }
        {desk === 'requests' && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="sansad-glass-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1c2e22]">
              Speaking Requests &amp; Points of Order
            </h2>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1 text-xs">
              {data.speakingRequests.map((r: any) => (
                <div
                  key={r.id}
                  className="p-3 rounded-lg bg-[#f3efe4] border border-[#243a2d]/15 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-[#1c2e22]">
                      {r.participantName} ({r.participantId})
                    </p>
                    <p className="text-[#526052]">
                      {r.category.replace(/_/g, ' ')} — {r.topic}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {r.status === 'PENDING' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              (tok) =>
                                chairReviewSpeakingRequest({
                                  data: {
                                    idToken: tok,
                                    requestId: r.id,
                                    house: activeHouse,
                                    decision: 'APPROVED',
                                  },
                                }),
                              'Request approved'
                            )
                          }
                          className="p-1.5 rounded bg-[#1f5c3e]/15 text-[#1f5c3e] cursor-pointer"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              (tok) =>
                                chairReviewSpeakingRequest({
                                  data: {
                                    idToken: tok,
                                    requestId: r.id,
                                    house: activeHouse,
                                    decision: 'REJECTED',
                                  },
                                }),
                              'Request rejected'
                            )
                          }
                          className="p-1.5 rounded bg-rose-500/15 text-rose-800 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <span className="font-mono text-[#73552d]">{r.status}</span>
                    )}
                  </div>
                </div>
              ))}
              {data.pointsOfOrder.map((p: any) => (
                <div
                  key={p.id}
                  className="p-3 rounded-lg bg-[#f3efe4] border border-[#ab663b]/35 space-y-2"
                >
                  <p className="font-semibold text-[#1c2e22]">
                    Point of Order · {p.participantName} ({p.participantId})
                  </p>
                  <p className="text-[#425644]">{p.reason}</p>
                  {p.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) =>
                              chairResolvePointOfOrder({
                                data: {
                                  idToken: tok,
                                  pooId: p.id,
                                  house: activeHouse,
                                  status: 'UPHELD',
                                  ruling: 'Point of Order upheld by the Chair.',
                                },
                              }),
                            'Point of Order upheld'
                          )
                        }
                        className="px-2.5 py-1 rounded bg-[#1f5c3e]/15 text-[#1f5c3e] cursor-pointer"
                      >
                        Uphold
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            (tok) =>
                              chairResolvePointOfOrder({
                                data: {
                                  idToken: tok,
                                  pooId: p.id,
                                  house: activeHouse,
                                  status: 'OVERRULED',
                                  ruling: 'Point of Order overruled by the Chair.',
                                },
                              }),
                            'Point of Order overruled'
                          )
                        }
                        className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-900 cursor-pointer"
                      >
                        Overrule
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="sansad-glass-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1c2e22] flex items-center gap-2">
              <ShieldAlert size={16} className="text-[#73552d]" /> Chair’s conduct log
            </h2>
            <p className="text-[11px] text-[#526052]">
              Record a warning, a call for order or a referral and the reason for it. Presiding officers and authorised organisers can review the entry. Use the sitting controls to pause proceedings or end a speech.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <select
                value={conductAction}
                onChange={(e) => setConductAction(e.target.value as any)}
                className="px-3 py-2 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22]"
              >
                <option value="CALL_FOR_ORDER">Call for Order</option>
                <option value="WARNING">Record Warning</option>
                <option value="WITHDRAW_REMARKS">Direct Withdrawal of Remarks</option>
                <option value="END_SPEECH">End Ongoing Speech</option>
                <option value="REFER_ORGANISERS">Refer to Organising Committee</option>
                <option value="SUSPEND_PROCEEDINGS">Suspend Proceedings</option>
              </select>
              <input
                type="text"
                placeholder="Participant ID (optional)"
                value={conductTargetId}
                onChange={(e) => setConductTargetId(e.target.value.toUpperCase())}
                className="px-3 py-2 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22] font-mono"
              />
            </div>
            <div className="flex gap-2 text-xs">
              <input
                type="text"
                placeholder="Procedural reason…"
                value={conductReason}
                onChange={(e) => setConductReason(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#243a2d]/20 text-[#1c2e22]"
              />
              <button
                type="button"
                onClick={() =>
                  runAction(
                    (tok) =>
                      chairRecordConduct({
                        data: {
                          idToken: tok,
                          house: activeHouse,
                          ...(conductTargetId ? { participantId: conductTargetId } : {}),
                          actionType: conductAction,
                          reason: conductReason || 'Recorded by Chair',
                        },
                      }),
                    'Private conduct record saved'
                  )
                }
                className="px-3.5 py-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-900 font-semibold cursor-pointer"
              >
                Record
              </button>
            </div>
          </section>
        </div>}
      </div>
    </ReviewShell>
  );
}
