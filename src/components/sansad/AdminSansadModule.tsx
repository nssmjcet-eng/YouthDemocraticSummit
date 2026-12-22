import {JudgeAccess, WinnerPhoto} from './JudgingManagement';
import {legislativeStages,billTitle} from '@/config/digital-legislation';
import {adminPostActivity} from '@/functions/sansad';
import { HouseProfiles } from './HouseProfiles';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  Shield,
  KeyRound,
  Users,
  Vote,
  Megaphone,
  Award,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import {
  adminBulkGenerateCreds,
  adminCreateMotion,
  adminGenerateParticipantCred,
  adminGetAttendanceMonitor,
  adminGetEvaluations,
  adminGetSansadCommandCentre,
  adminPostAnnouncement,
  adminResetParticipantPwd,
  adminSaveShortlist,
  adminSetAttendance,
  adminSetParticipantStatus,
  adminSyncMpRoster,

  chairTransitionMotion,
  chairOpenDivision,
  superAdminSetEmergencyVoting,
  superAdminSetHouseAccess,
  superAdminSetPortalEnabled,
  superAdminSetVisibility,
  superAdminUpdateAdminPermissions,
} from '@/functions/sansad';
import {
  ADMIN_PERMISSIONS,
  ADMIN_PERMISSION_LABELS,
  type AdminPermission,
  type HouseAccessMode,
  type HouseType,
  type MajorityType,
  type MotionType,
  type PresidingRole,
  type SansadPublicVisibility,
} from '@/types/sansad';

type SubTab = 'legislation' | 'profiles' | 'command' | 'credentials' | 'attendance' | 'motions' | 'announcements' | 'evaluations';

export function AdminSansadModule({ getFreshToken }: { getFreshToken: () => Promise<string> }) {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<SubTab>('command');
  const [starting, setStarting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [oneTimeCred, setOneTimeCred] = useState<any>(null);
  const [bulkCreds, setBulkCreds] = useState<any[] | null>(null);
  const [copiedId, setCopiedId] = useState('');

  // Attendance filters
  const [attSearch, setAttSearch] = useState('');
  const [attHouse, setAttHouse] = useState('ALL');

  // Motion form
  const [mTitle, setMTitle] = useState('');
  const [mQuestion, setMQuestion] = useState('');
  const [mHouse, setMHouse] = useState<HouseType>('LOK_SABHA');
  const [mType, setMType] = useState<MotionType>('ORDINARY_BILL');
  const [mMajority, setMMajority] = useState<MajorityType>('SIMPLE_PRESENT_AND_VOTING');
  const [mDuration, setMDuration] = useState(120);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTarget, setAnnTarget] = useState<
    'PUBLIC' | 'ALL_PARTICIPANTS' | 'LOK_SABHA' | 'RAJYA_SABHA' | 'BLOC' | 'PARTICIPANT'
  >('ALL_PARTICIPANTS');
  const [annTargetVal, setAnnTargetVal] = useState('');

  // Shortlist form
  const [slCategory, setSlCategory] = useState('');
  const [slPid, setSlPid] = useState('');


  const { data: cmd, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-sansad-command'],
    retry: 1,
    refetchInterval: 15_000,
    queryFn: async () => adminGetSansadCommandCentre({ data: { idToken: await getFreshToken() } }),
  });

  const { data: monitor } = useQuery({
    queryKey: ['admin-sansad-attendance'],
    queryFn: async () => adminGetAttendanceMonitor({ data: { idToken: await getFreshToken() } }),
    enabled: subTab === 'attendance' || subTab === 'credentials',
  });

  const { data: evalData } = useQuery({
    queryKey: ['admin-sansad-evaluations'],
    queryFn: async () => adminGetEvaluations({ data: { idToken: await getFreshToken() } }),
    enabled: subTab === 'evaluations' && !!cmd?.actor.isSuperAdmin,
    refetchInterval: subTab === 'evaluations' ? 15000 : false,
  });

  async function run(fn: (tok: string) => Promise<any>, okMsg: string) {
    setFeedback('');
    try {
      const tok = await getFreshToken();
      const res = await fn(tok);
      setFeedback(okMsg);
      await qc.invalidateQueries({ queryKey: ['admin-sansad-command'] });
      await qc.invalidateQueries({ queryKey: ['admin-sansad-attendance'] });
      await qc.invalidateQueries({ queryKey: ['admin-sansad-evaluations'] });
      return res;
    } catch (err: any) {
      setFeedback(String(err?.message || 'Action failed').replace(/^[A-Z_]+:\s*/, ''));
      return null;
    }
  }

  if (!cmd && (error || !isLoading)) {
    return <div className="p-6" role="alert">
      <p>The Sansad Live command centre could not load.</p>
      <button type="button" className="mt-3 underline" onClick={() => void refetch()}>Try again</button>
    </div>;
  }
  if (!cmd) {
    return <div className="p-6 text-sm text-muted-foreground">Loading Sansad Live Command Centre…</div>;
  }

  const isSuper = cmd.actor.isSuperAdmin;
  const perms = new Set(cmd.actor.permissions);
  const can = (p: AdminPermission) => isSuper || perms.has(p);

  const filteredMonitorRows = (monitor?.rows || []).filter((r: any) => {
    if (attHouse !== 'ALL' && r.house !== attHouse) return false;
    if (attSearch.trim()) {
      const q = attSearch.trim().toLowerCase();
      return (
        r.participantId.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.partyName.toLowerCase().includes(q) ||
        r.bloc.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Shield className="text-amber-500" size={20} /> SANSAD LIVE — Parliamentary Command Centre
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Roster: {cmd.rosterSummary.total} MPs · Generated: {cmd.rosterSummary.generated} · Pending:{' '}
            {cmd.rosterSummary.pending}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/sansad-live/legislation">Legislative tracker</Link>
          <Link to="/sansad-live/archives">Archive</Link>
          <Link to="/sansad-live/electronic-division">Division guide</Link>
          {(isSuper || cmd.actor.presidingRole !== 'NONE') && <Link
            to="/presiding-officer"
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-muted"
          >
            Presiding Officer Console <ExternalLink size={12} />
          </Link>}
          <Link
            to="/sansad-live"
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-muted"
          >
            Sansad Live <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      <section className="sansad-guide" aria-label="MP access">
        <div><h3>Member access</h3><p>Sync MPs from finalists creates seat IDs for accepted team members. To issue passwords, the super admin selects Generate beside a member or Generate MISSING for the roster. Each password is shown once.</p>
        <Link to="/participants">Open MP sign-in ↗</Link></div>
        <div><h3>Sitting status</h3><p>Public feed · {cmd.settings.publicVisibility} · MP sign-in · {cmd.settings.participantPortalEnabled ? 'Open' : 'Closed'} · House · {cmd.settings.houseAccessMode.replaceAll('_',' ')}</p>
        {isSuper && import.meta.env.DEV && import.meta.env['VITE_YDS_REHEARSAL'] === 'true' && <button type="button" disabled={starting} onClick={async () => {
          setStarting(true);
          try {
            await run(async idToken => {
              await superAdminSetPortalEnabled({data:{idToken,enabled:true}});
              await superAdminSetHouseAccess({data:{idToken,houseAccessMode:'DAY_02_LOK_SABHA',jointSittingAuthorized:false}});
              await superAdminSetVisibility({data:{idToken,visibility:'LIVE'}});
              if (cmd.settings.emergencyVotingSuspended) throw Error('Feed and portal open. Lift the emergency voting suspension before opening a division.');
              if (cmd.motions.some(m => m.house === 'LOK_SABHA' && m.status === 'VOTING_OPEN' && Number(m.closesAtMs) > Date.now())) return;
              const motion = await adminCreateMotion({data:{idToken,house:'LOK_SABHA',title:'Practice division',question:'Shall the House adopt the proposed order of business?',motionType:'ORDINARY_BILL',majorityType:'SIMPLE_PRESENT_AND_VOTING',durationSec:1800}});
              await chairTransitionMotion({data:{idToken,motionId:motion.id,targetStatus:'READY_FOR_APPROVAL'}});
              await chairOpenDivision({data:{idToken,motionId:motion.id}});
            }, 'Lok Sabha rehearsal is live. Sign in as an active Lok Sabha MP to vote.');
          } finally { setStarting(false); }
        }}>{starting ? 'Starting rehearsal…' : 'Start Lok Sabha voting rehearsal'}</button>}</div>
      </section>
      {!cmd.firebaseAdminConfigured && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-400" />
          <div>
            <strong>Firebase Admin SDK Service Account not configured in .env:</strong> Add{' '}
            <code>FIREBASE_SERVICE_ACCOUNT_JSON</code> (or <code>FIREBASE_CLIENT_EMAIL</code> +{' '}
            <code>FIREBASE_PRIVATE_KEY</code>) to <code>.env</code> to enable live Firebase MP account
            provisioning &amp; password resets.
          </div>
        </div>
      )}

      {subTab==='legislation' && can('PARLIAMENTARY_ACTIVITY_UPDATE') && <form className="dp-tools" onSubmit={async e=>{
        e.preventDefault();
        const fields=new FormData(e.currentTarget);
        await run(tok=>adminPostActivity({data:{idToken:tok,type:'LEGISLATIVE_STAGE',title:String(fields.get('stage')),house:String(fields.get('house')) as HouseType,summary:String(fields.get('summary'))}}),'Stage entered in the parliamentary record');
      }}><h3>{billTitle}</h3><label>House<select name="house"><option value="LOK_SABHA">Lok Sabha</option><option value="RAJYA_SABHA">Rajya Sabha</option><option value="JOINT_SITTING">Joint sitting</option></select></label><label>Stage<select name="stage">{legislativeStages.map(s=><option key={s}>{s}</option>)}</select></label><label>Official entry<input name="summary" required maxLength={600}/></label><button type="submit">Record stage</button></form>}
      {feedback && (
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/30 text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['command', 'Command & Permissions', Shield],
            ['legislation','Legislative record',Vote],
            ['profiles', 'Chairs & portraits', Users],
            ['credentials', 'MP Credentials', KeyRound],
            ['attendance', 'Login & Attendance', Users],
            ['motions', 'Electronic Divisions', Vote],
            ['announcements', 'Announcements', Megaphone],
            ['evaluations', 'Evaluations & Awards', Award],
          ] as const
        ).filter(([id])=>id!=='evaluations'||isSuper).filter(([id])=>id !== 'legislation' || can('PARLIAMENTARY_ACTIVITY_UPDATE')).filter(([id])=>id !== 'profiles' || can('LIVE_SPEAKER_UPDATE')).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
              subTab === id
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card border-border hover:bg-muted'
            }`}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {subTab === 'profiles' && can('LIVE_SPEAKER_UPDATE') && <HouseProfiles token={getFreshToken}/>}
      {/* 1. Command & Permissions */}
      {subTab === 'command' && (
        <div className="space-y-6">
          {isSuper ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <h3 className="text-sm font-semibold">Public Sansad Live Visibility</h3>
                  <select
                    value={cmd.settings.publicVisibility}
                    onChange={(e) => {
                      const visibility = e.currentTarget.value as SansadPublicVisibility;
                      void run(
                        (tok) =>
                          superAdminSetVisibility({
                            data: { idToken: tok, visibility },
                          }),
                        'Public visibility updated'
                      );
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="COMING_SOON">COMING SOON (Unpublished Data Protected)</option>
                    <option value="LIVE">LIVE</option>
                    <option value="SUSPENDED">TEMPORARILY SUSPENDED</option>
                    <option value="CONCLUDED">SESSION CONCLUDED</option>
                    <option value="ARCHIVED">ARCHIVED PROCEEDINGS</option>
                  </select>

                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="text-xs font-medium">Participant Portal Login</span>
                    <button
                      type="button"
                      onClick={() =>
                        run(
                          (tok) =>
                            superAdminSetPortalEnabled({
                              data: { idToken: tok, enabled: !cmd.settings.participantPortalEnabled },
                            }),
                          `Participant portal ${!cmd.settings.participantPortalEnabled ? 'enabled' : 'disabled'}`
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        cmd.settings.participantPortalEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {cmd.settings.participantPortalEnabled ? 'ENABLED' : 'DISABLED'}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <h3 className="text-sm font-semibold">House-Wise Access Mode</h3>
                  <select
                    value={cmd.settings.houseAccessMode}
                    onChange={(e) => {
                      const mode = e.target.value as HouseAccessMode;
                      run(
                        (tok) =>
                          superAdminSetHouseAccess({
                            data: {
                              idToken: tok,
                              houseAccessMode: mode,
                              jointSittingAuthorized: mode === 'JOINT_SITTING',
                            },
                          }),
                        `House access mode set to ${mode}`
                      );
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="LOCKED">LOCKED (All MP access disabled)</option>
                    <option value="DAY_01_ORIENTATION">DAY 01 — ORIENTATION (Voting disabled)</option>
                    <option value="DAY_02_LOK_SABHA">DAY 02 — LOK SABHA (75 MPs)</option>
                    <option value="DAY_03_RAJYA_SABHA">DAY 03 — RAJYA SABHA (50 MPs)</option>
                    <option value="JOINT_SITTING">AUTHORISED JOINT SITTING (125 MPs)</option>
                    <option value="EVENT_CONCLUDED">EVENT CONCLUDED (Read-only)</option>
                  </select>

                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="text-xs font-medium">Emergency Voting Suspension</span>
                    <button
                      type="button"
                      onClick={() =>
                        run(
                          (tok) =>
                            superAdminSetEmergencyVoting({
                              data: {
                                idToken: tok,
                                suspended: !cmd.settings.emergencyVotingSuspended,
                                reason: 'Super Admin emergency toggle',
                              },
                            }),
                          'Emergency voting status updated'
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        cmd.settings.emergencyVotingSuspended
                          ? 'bg-rose-600 text-white'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {cmd.settings.emergencyVotingSuspended ? 'SUSPENDED' : 'NORMAL'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Granular Admin Permissions & Presiding Officer Assignment */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-4">
                <h3 className="text-sm font-semibold">
                  Granular Administrator Permissions &amp; Presiding Officer Roles
                </h3>
                <div className="space-y-4">
                  {cmd.adminUsers.map((adm: any) => (
                    <AdminPermRow
                      key={adm.email}
                      adm={adm}
                      onSave={(permissions, presidingRole, presidingTitle) =>
                        run(
                          (tok) =>
                            superAdminUpdateAdminPermissions({
                              data: {
                                idToken: tok,
                                targetEmail: adm.email,
                                permissions,
                                presidingRole,
                                presidingTitle,
                              },
                            }),
                          `Updated permissions for ${adm.email}`
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl border border-border bg-card text-xs text-muted-foreground">
              Your assigned parliamentary permissions:{' '}
              {cmd.actor.permissions.length > 0 ? cmd.actor.permissions.join(', ') : 'None assigned yet.'}
            </div>
          )}
        </div>
      )}

      {/* 2. Credentials */}
      {subTab === 'credentials' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {isSuper && <button
              type="button"
              onClick={() => run((tok) => adminSyncMpRoster({ data: { idToken: tok } }), 'MP roster synced from ACCEPTED teams')}
              className="px-3 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} /> Sync MPs from finalists
            </button>}
            {isSuper && (
              <>
                {(['LOK_SABHA', 'RAJYA_SABHA', 'MISSING', 'ALL'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={async () => {
                      const res = await run(
                        (tok) => adminBulkGenerateCreds({ data: { idToken: tok, scope } }),
                        `Bulk generation (${scope}) completed`
                      );
                      if (res?.results) setBulkCreds(res.results.filter((r: any) => r.temporaryPassword));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium cursor-pointer"
                  >
                    Generate {scope.replace('_', ' ')}
                  </button>
                ))}
              </>
            )}
          </div>

          {oneTimeCred && (
            <div className="p-4 rounded-xl border-2 border-amber-500/50 bg-amber-500/10 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <strong className="text-amber-300">ONE-TIME CREDENTIAL CARD (Not stored in DB)</strong>
                <button
                  type="button"
                  onClick={() => setOneTimeCred(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <p>
                <strong>Name:</strong> {oneTimeCred.fullName} · <strong>ID:</strong>{' '}
                <code>{oneTimeCred.participantId}</code> · <strong>House:</strong> {oneTimeCred.house}
              </p>
              <div className="flex items-center gap-2">
                <strong>Temporary Password:</strong>{' '}
                <code className="px-2 py-0.5 rounded bg-black/40 text-amber-200">
                  {oneTimeCred.temporaryPassword}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(
                      `ID: ${oneTimeCred.participantId}\nPassword: ${oneTimeCred.temporaryPassword}\nLogin: ${window.location.origin}/participants`
                    );
                    setCopiedId(oneTimeCred.participantId);
                  }}
                  className="px-2 py-0.5 rounded bg-white/10 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === oneTimeCred.participantId ? <Check size={12} /> : <Copy size={12} />} Copy
                </button>
              </div>
            </div>
          )}

          {bulkCreds && bulkCreds.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-500/40 bg-card space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <strong>Generated Bulk Credentials ({bulkCreds.length}) — Save Now (Shown Once)</strong>
                <button type="button" onClick={() => setBulkCreds(null)} className="underline cursor-pointer">
                  Close
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-1 font-mono">
                {bulkCreds.map((c) => (
                  <div key={c.participantId}>
                    {c.participantId} | {c.fullName} | {c.temporaryPassword}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto border border-border rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-2.5">MP ID</th>
                  <th className="p-2.5">Name</th>
                  <th className="p-2.5">House</th>
                  <th className="p-2.5">Party</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMonitorRows.map((r: any) => (
                  <tr key={r.participantId} className="border-t border-border">
                    <td className="p-2.5 font-mono">{r.participantId}</td>
                    <td className="p-2.5">{r.fullName}</td>
                    <td className="p-2.5">{r.house}</td>
                    <td className="p-2.5">{r.partyName}</td>
                    <td className="p-2.5">
                      {r.credentialStatus} / {r.accountStatus}
                    </td>
                    <td className="p-2.5 flex flex-wrap gap-1.5">
                      {isSuper && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await run(
                              (tok) =>
                                adminGenerateParticipantCred({
                                  data: { idToken: tok, participantId: r.participantId },
                                }),
                              `Generated credential for ${r.participantId}`
                            );
                            if (res) setOneTimeCred(res);
                          }}
                          className="px-2 py-1 rounded bg-primary/15 text-primary cursor-pointer"
                        >
                          Generate
                        </button>
                      )}
                      {can('PASSWORD_RESET') && r.credentialStatus === 'GENERATED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await run(
                              (tok) =>
                                adminResetParticipantPwd({
                                  data: { idToken: tok, participantId: r.participantId },
                                }),
                              `Reset password for ${r.participantId}`
                            );
                            if (res) setOneTimeCred(res);
                          }}
                          className="px-2 py-1 rounded bg-amber-500/15 text-amber-300 cursor-pointer"
                        >
                          Reset password
                        </button>
                      )}
                      {can('PARTICIPANT_ACCOUNT_MGMT') && (
                        <button
                          type="button"
                          onClick={() =>
                            run(
                              (tok) =>
                                adminSetParticipantStatus({
                                  data: {
                                    idToken: tok,
                                    participantId: r.participantId,
                                    status: r.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                  },
                                }),
                              `Updated status for ${r.participantId}`
                            )
                          }
                          className="px-2 py-1 rounded bg-rose-500/15 text-rose-300 cursor-pointer"
                        >
                          {r.accountStatus === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Attendance & Login Monitor */}
      {subTab === 'attendance' && monitor && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
            {[
              ['Total MPs', monitor.stats.totalRegistered],
              ['Generated', monitor.stats.generatedAccounts],
              ['Logged In', monitor.stats.loggedInCount],
              ['Online Now', monitor.stats.onlineCount],
              ['Physically Present', monitor.stats.presentCount],
              ['Voted (Open Div)', monitor.stats.votedCount],
            ].map(([lbl, val]) => (
              <div key={String(lbl)} className="p-3 rounded-xl border border-border bg-card">
                <p className="text-muted-foreground">{lbl}</p>
                <p className="text-lg font-bold mt-0.5">{val}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              placeholder="Search ID, name, party, bloc…"
              value={attSearch}
              onChange={(e) => setAttSearch(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-border bg-background flex-1 min-w-[200px]"
            />
            <select
              value={attHouse}
              onChange={(e) => setAttHouse(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-border bg-background"
            >
              <option value="ALL">All Houses</option>
              <option value="LOK_SABHA">Lok Sabha</option>
              <option value="RAJYA_SABHA">Rajya Sabha</option>
            </select>
          </div>

          <div className="overflow-x-auto border border-border rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-2.5">ID</th>
                  <th className="p-2.5">MP</th>
                  <th className="p-2.5">House / Seat</th>
                  <th className="p-2.5">Online</th>
                  <th className="p-2.5">Logins</th>
                  <th className="p-2.5">Last Login (IST)</th>
                  <th className="p-2.5">Physical Attendance</th>
                </tr>
              </thead>
              <tbody>
                {filteredMonitorRows.map((r: any) => (
                  <tr key={r.participantId} className="border-t border-border">
                    <td className="p-2.5 font-mono">{r.participantId}</td>
                    <td className="p-2.5">
                      {r.fullName}
                      <span className="block text-[10px] text-muted-foreground">
                        {r.partyName} · {r.bloc}
                      </span>
                    </td>
                    <td className="p-2.5">
                      {r.house} #{r.seatNumber}
                    </td>
                    <td className="p-2.5">
                      <span className={r.isOnline ? 'text-emerald-400 font-semibold' : 'text-muted-foreground'}>
                        {r.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td className="p-2.5">{r.loginCount}</td>
                    <td className="p-2.5">
                      {r.lastLoginAt
                        ? new Date(r.lastLoginAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                        : 'Never'}
                    </td>
                    <td className="p-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          run(
                            (tok) =>
                              adminSetAttendance({
                                data: {
                                  idToken: tok,
                                  participantId: r.participantId,
                                  status: r.physicalAttendance === 'PRESENT' ? 'ABSENT' : 'PRESENT',
                                },
                              }),
                            `Attendance updated for ${r.participantId}`
                          )
                        }
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          r.physicalAttendance === 'PRESENT'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {r.physicalAttendance}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Electronic Divisions */}
      {subTab === 'motions' && (
        <div className="space-y-4">
          {isSuper && (
            <div className="p-4 rounded-xl border border-border bg-card space-y-3 text-xs">
              <h3 className="text-sm font-semibold">Prepare Electronic Division Motion</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Motion Title"
                  value={mTitle}
                  onChange={(e) => setMTitle(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-border bg-background"
                />
                <select
                  value={mHouse}
                  onChange={(e) => setMHouse(e.target.value as HouseType)}
                  className="px-3 py-2 rounded-lg border border-border bg-background"
                >
                  <option value="LOK_SABHA">Lok Sabha</option>
                  <option value="RAJYA_SABHA">Rajya Sabha</option>
                  <option value="JOINT_SITTING">Joint Sitting</option>
                </select>
                <select
                  value={mType}
                  onChange={(e) => setMType(e.target.value as MotionType)}
                  className="px-3 py-2 rounded-lg border border-border bg-background"
                >
                  <option value="ORDINARY_BILL">Ordinary Bill</option>
                  <option value="AMENDMENT">Amendment</option>
                  <option value="CLAUSE">Clause</option>
                  <option value="CONSIDERATION">Consideration Motion</option>
                  <option value="RESOLUTION">Resolution</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Complete question to put to the House…"
                value={mQuestion}
                onChange={(e) => setMQuestion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={mMajority}
                  onChange={(e) => setMMajority(e.target.value as MajorityType)}
                  className="px-3 py-2 rounded-lg border border-border bg-background"
                >
                  <option value="SIMPLE_PRESENT_AND_VOTING">Simple Majority (Present &amp; Voting)</option>
                  <option value="ABSOLUTE">Absolute Majority</option>
                  <option value="SPECIAL_TWO_THIRDS">Special 2/3rds Majority</option>
                </select>
                <input
                  type="number"
                  min={30}
                  max={1800}
                  value={mDuration}
                  onChange={(e) => setMDuration(Number(e.target.value))}
                  className="w-28 px-3 py-2 rounded-lg border border-border bg-background"
                />
                <button
                  type="button"
                  onClick={() =>
                    run(
                      (tok) =>
                        adminCreateMotion({
                          data: {
                            idToken: tok,
                            title: mTitle,
                            question: mQuestion,
                            house: mHouse,
                            motionType: mType,
                            majorityType: mMajority,
                            durationSec: mDuration,
                          },
                        }),
                      'Voting motion created'
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold cursor-pointer"
                >
                  Create Motion
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {cmd.motions.map((m: any) => (
              <div
                key={m.id}
                className="p-3.5 rounded-xl border border-border bg-card flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-mono text-amber-400">{m.motionCode}</span> ·{' '}
                  <strong>{m.title}</strong> ({m.house})
                  <p className="text-muted-foreground mt-0.5">{m.question}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono px-2 py-0.5 rounded bg-muted">{m.status}</span>
                  {m.status === 'DRAFT' && (
                    <button
                      type="button"
                      onClick={() =>
                        run(
                          (tok) =>
                            chairTransitionMotion({
                              data: {
                                idToken: tok,
                                motionId: m.id,
                                targetStatus: 'READY_FOR_APPROVAL',
                              },
                            }),
                          'Motion submitted to Chair'
                        )
                      }
                      className="px-2.5 py-1 rounded bg-primary text-primary-foreground cursor-pointer"
                    >
                      Send to Chair
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Announcements */}
      {subTab === 'announcements' && (
        <div className="p-4 rounded-xl border border-border bg-card space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Publish Parliamentary Announcement</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="Title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border bg-background"
            />
            <select
              value={annTarget}
              onChange={(e) => setAnnTarget(e.target.value as any)}
              className="px-3 py-2 rounded-lg border border-border bg-background"
            >
              <option value="PUBLIC">Public Visitors</option>
              <option value="ALL_PARTICIPANTS">All Participants</option>
              <option value="LOK_SABHA">Lok Sabha Only</option>
              <option value="RAJYA_SABHA">Rajya Sabha Only</option>
              <option value="BLOC">Specific Bloc</option>
              <option value="PARTICIPANT">Specific MP ID</option>
            </select>
            {(annTarget === 'BLOC' || annTarget === 'PARTICIPANT') && (
              <input
                type="text"
                placeholder={annTarget === 'BLOC' ? 'NDA / INDIA / FEDERAL' : 'YDS-LS-001'}
                value={annTargetVal}
                onChange={(e) => setAnnTargetVal(e.target.value)}
                className="px-3 py-2 rounded-lg border border-border bg-background"
              />
            )}
          </div>
          <textarea
            rows={3}
            placeholder="Announcement message (plain text)…"
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background"
          />
          <button
            type="button"
            onClick={() =>
              run(
                (tok) =>
                  adminPostAnnouncement({
                    data: {
                      idToken: tok,
                      title: annTitle,
                      body: annBody,
                      targetType: annTarget,
                      ...(annTargetVal ? { targetValue: annTargetVal } : {}),
                    },
                  }),
                'Announcement published'
              )
            }
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold cursor-pointer"
          >
            Publish Announcement
          </button>
        </div>
      )}

      {/* 6. Evaluations & Award Shortlisting */}
      {subTab === 'evaluations' && isSuper && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <JudgeAccess token={getFreshToken} members={evalData?.participants ?? []} evaluations={evalData?.evaluations ?? []}/>
          <div className="p-4 rounded-xl border border-border bg-card space-y-3">
            <h3 className="text-sm font-semibold">Award Shortlisting</h3>
            <input
              type="text"
              aria-label="Award category" maxLength={120} placeholder="Enter an award category"
              value={slCategory}
              onChange={(e) => setSlCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background"
            />
            <label>Nominee
              <select className="block border p-2 w-full" value={slPid} onChange={e=>setSlPid(e.target.value)}>
                <option value="">Select an MP</option>
                {evalData?.participants.map((p:any)=><option key={p.participantId} value={p.participantId}>{p.fullName} · {p.participantId}</option>)}
              </select>
            </label>
            {slPid && <p>Judge scores: {evalData?.evaluations.filter((e:any)=>e.participantId===slPid).map((e:any)=>e.judgeEmail+' · '+e.totalScore+'/100').join(', ') || 'None recorded'}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!slCategory.trim() || !slPid || evalData?.shortlists.some((item:any) => item.category === slCategory.trim() && ["APPROVED","PUBLISHED"].includes(item.status))}
                onClick={() =>
                  run(
                    (tok) =>
                      adminSaveShortlist({
                        data: {
                          idToken: tok,
                          category: slCategory,
                          nominees: [{ participantId: slPid, fullName: "", rank: 1 }],
                          status: 'SHORTLISTED',
                        },
                      }),
                    'Shortlist saved'
                  )
                }
                className="px-3 py-2 rounded-lg bg-secondary text-secondary-foreground font-semibold cursor-pointer"
              >
                Save Shortlist
              </button>
            </div>
            {(evalData?.shortlists || []).length > 0 && (
              <div className="pt-2 border-t border-border space-y-1.5">
                {evalData?.shortlists.map((s: any) => (
                  <details key={s.id} className="p-3 rounded border bg-muted/40">
                    <summary className="cursor-pointer"><strong>{s.category}</strong> · {s.status}</summary><div>
                      {s.nominees?.map((n:any)=><WinnerPhoto key={n.participantId} category={s.category} nominee={n} token={getFreshToken} refresh={()=>qc.invalidateQueries({queryKey:['admin-sansad-evaluations']})}/>)}
                    </div>
                    {s.status === "SHORTLISTED" && <button type="button" className="underline" onClick={() => void run(tok => adminSaveShortlist({data:{idToken:tok,category:s.category,nominees:[],status:"APPROVED"}}), "Shortlist approved")}>Approve this award</button>}
                    {isSuper && s.status === 'APPROVED' && <button type="button" className="underline" onClick={()=>{
                      if (window.confirm('Publish the approved '+s.category+' award on the results page?')) void run(tok=>adminSaveShortlist({data:{idToken:tok,category:s.category,nominees:[],status:'PUBLISHED'}}),'Award published');
                    }}>Publish award</button>}
                  </details>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminPermRow({
  adm,
  onSave,
}: {
  adm: any;
  onSave: (perms: AdminPermission[], presidingRole: PresidingRole, presidingTitle: string) => void;
}) {
  const [perms, setPerms] = useState<AdminPermission[]>(adm.permissions || []);
  const [role, setRole] = useState<PresidingRole>(adm.presidingRole || 'NONE');
  const [title, setTitle] = useState<string>(adm.presidingTitle || '');

  const toggle = (p: AdminPermission) => {
    setPerms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  return (
    <div className="p-3 rounded-xl border border-border space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong>{adm.email}</strong> <span className="text-muted-foreground">({adm.role})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as PresidingRole)}
            className="px-2 py-1 rounded border border-border bg-background"
          >
            <option value="NONE">No Presiding Role</option>
            <option value="SPEAKER_LOK_SABHA">Speaker — Lok Sabha</option>
            <option value="CHAIRMAN_RAJYA_SABHA">Chairman — Rajya Sabha</option>
            <option value="JOINT_PRESIDING_OFFICER">Joint Sitting Presiding Officer</option>
          </select>
          <input
            type="text"
            placeholder="Title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-2 py-1 rounded border border-border bg-background"
          />
          <button
            type="button"
            onClick={() => onSave(perms, role, title)}
            className="px-3 py-1 rounded bg-primary text-primary-foreground font-semibold cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
      {adm.role !== 'SUPER_ADMIN' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
          {ADMIN_PERMISSIONS.filter(p=>p!=='PARTICIPANT_CREDENTIAL_GEN' && p!=='AWARD_PUBLICATION' && p!=='AWARD_SHORTLISTING' && p!=='EVALUATION_SCORE_MGMT').map((p) => (
            <label key={p} className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={perms.includes(p)} onChange={() => toggle(p)} />
              <span className="truncate">{ADMIN_PERMISSION_LABELS[p]}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
