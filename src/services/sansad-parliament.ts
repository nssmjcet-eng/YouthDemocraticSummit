import {getAdminContextByToken} from './sansad-auth';
import { ObjectId, type Db } from 'mongodb';
import { getMongoDb } from './mongo-client';
import {
  requireAdminPermission,
  requireParticipantByToken,
  requirePresidingOfficer,
  requireSuperAdminContext,
} from './sansad-auth';
import {
  assertNoMongoOperators,
  assertSafeString,
  escapeRegex,
  requireRateLimit,
  sanitizePlainText,
} from './rate-limit';
import {
  appendAuditLog,
  bumpStateVersion,
  getSansadSettings,
} from './sansad-db';
import {
  ADMIN_PERMISSIONS,
  QUORUM_FRAMEWORK,
  type AdminPermission,
  type AmendmentStatus,
  type BusinessType,
  type HouseAccessMode,
  type HouseType,
  type PresidingRole,
  type SansadPublicVisibility,
  type SessionStatus,
  type SpeakingRequestCategory,
} from '@/types/sansad';

const ONLINE_THRESHOLD_MS = 60_000;

export function activeHouseFromMode(mode: HouseAccessMode): HouseType {
  if (mode === 'DAY_03_RAJYA_SABHA') return 'RAJYA_SABHA';
  if (mode === 'JOINT_SITTING') return 'JOINT_SITTING';
  return 'LOK_SABHA';
}

export async function getOrCreateSession(db: Db, house: HouseType) {
  const existing = await db.collection('parliamentarySessions').findOne({ house });
  if (existing) return existing;

  const quorum = QUORUM_FRAMEWORK[house];
  const doc = {
    house,
    status: 'NOT_STARTED' as SessionStatus,
    businessType: 'LEGISLATIVE_BUSINESS' as BusinessType,
    sessionTitle:
      house === 'LOK_SABHA'
        ? 'Lok Sabha — Sitting'
        : house === 'RAJYA_SABHA'
          ? 'Rajya Sabha — Sitting'
          : 'Joint Sitting of Parliament',
    currentTopic: 'Awaiting Presiding Officer call to order',
    presidingOfficerName: house === 'RAJYA_SABHA' ? 'Hon. Chairman' : 'Hon. Speaker',
    presidingOfficerTitle:
      house === 'RAJYA_SABHA'
        ? 'Chairman, Rajya Sabha'
        : house === 'JOINT_SITTING'
          ? 'Presiding Officer, Joint Sitting'
          : 'Speaker, Lok Sabha',
    presidingOfficerPhotoId: null,
    quorumRequired: quorum.required,
    currentSpeaker: null,
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  };

  await db.collection('parliamentarySessions').updateOne(
    { house },
    { $setOnInsert: doc },
    { upsert: true }
  );
  return doc;
}

// ── Public Sansad Live State (Strictly Gated by Super Admin Visibility) ──

// Share only the public projection. Every request still checks the current visibility.
let publicSnapshot: {
  db: Db;
  key: string;
  expires: number;
  pending: ReturnType<typeof readPublishedHouse>;
} | undefined;

export async function getPublicSansadLiveState(dbOverride?: Db) {
  const db = dbOverride || (await getMongoDb());
  const settings = await getSansadSettings(db);

  if (!['LIVE', 'CONCLUDED', 'ARCHIVED'].includes(settings.publicVisibility)) {
    return {
      publicVisibility: settings.publicVisibility,
      stateVersion: settings.stateVersion,
      serverTime: Date.now(),
      published: false as const,
      message:
        settings.publicVisibility === 'COMING_SOON'
          ? 'The House is yet to convene. Live parliamentary proceedings will be available upon official activation.'
          : 'Live parliamentary feed is temporarily suspended by order of the Super Admin.',
    };
  }

  const key = [settings.publicVisibility, settings.stateVersion, settings.houseAccessMode].join("/");
  if (!publicSnapshot || publicSnapshot.db !== db || publicSnapshot.key !== key || publicSnapshot.expires <= Date.now()) {
    const pending = readPublishedHouse(db, settings);
    publicSnapshot = { db, key, expires: Date.now() + 3000, pending };
    void pending.catch(() => { if (publicSnapshot?.pending === pending) publicSnapshot = undefined; });
  }
  return { ...await publicSnapshot.pending, serverTime: Date.now() };
}

async function readPublishedHouse(db: Db, settings: Awaited<ReturnType<typeof getSansadSettings>>) {
  const activeHouse = activeHouseFromMode(settings.houseAccessMode);
  const [session, activities, announcements, declaredMotions, seats] = await Promise.all([
    getOrCreateSession(db, activeHouse),
    db
      .collection('parliamentaryActivities')
      .find({ isPublic: true, type: { $ne: 'LEGISLATIVE_STAGE' } })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray(),
    db
      .collection('parliamentaryAnnouncements')
      .find({ isActive: true, targetType: 'PUBLIC' })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray(),
    db
      .collection('votingMotions')
      .find({ status: { $in: ['OFFICIALLY_DECLARED', 'ARCHIVED'] } })
      .sort({ declaredAt: -1 })
      .limit(10)
      .toArray(),
    db
      .collection('participants')
      .find(
        {},
        {
          projection: {
            _id: 0,
            participantId: 1,
            fullName: 1,
            photoId: 1,
            house: 1,
            seatNumber: 1,
            partyId: 1,
            partyName: 1,
            partyAbbreviation: 1,
            partyLogoId: 1,
            bloc: 1,
            portfolio: 1,
            constituency: 1,
            state: 1,
          },
        }
      )
      .sort({ house: 1, seatNumber: 1 })
      .toArray(),
  ]);

  // Keep the public view serializable even if a database adapter retains its ID.
  const publicSeats = seats.map(({ _id, ...seat }) => seat);
  return {
    publicVisibility: settings.publicVisibility,
    houseAccessMode: settings.houseAccessMode,
    activeHouse,
    stateVersion: settings.stateVersion,
    serverTime: Date.now(),
    published: true as const,
    session: {
      house: session['house'],
      status: session['status'],
      businessType: session['businessType'],
      sessionTitle: session['sessionTitle'],
      currentTopic: session['currentTopic'],
      presidingOfficerName: session['presidingOfficerName'],
      presidingOfficerTitle: session['presidingOfficerTitle'],
      presidingOfficerPhotoId: session['presidingOfficerPhotoId'],
      currentSpeaker: session['currentSpeaker'],
    },
    activities: activities.map((a) => ({
      id: a._id.toString(),
      house: a['house'],
      type: a['type'],
      title: a['title'],
      summary: a['summary'],
      actorName: a['actorName'] || null,
      createdAt: a['createdAt'],
    })),
    announcements: announcements.map((a) => ({
      id: a._id.toString(),
      title: a['title'],
      body: a['body'],
      priority: a['priority'],
      createdAt: a['createdAt'],
    })),
    declaredResults: declaredMotions.map((m) => ({
      id: m._id.toString(),
      motionCode: m['motionCode'],
      title: m['title'],
      question: m['question'],
      house: m['house'],
      motionType: m['motionType'],
      majorityType: m['majorityType'],
      billReference: m['billReference'],
      clauseNumber: m['clauseNumber'],
      tally: m['tally'],
      castingVote: m['castingVote'] || null,
      declaredAt: m['declaredAt'],
    })),
    allSeats: publicSeats,
    jointSittingAuthorized: Boolean(settings.jointSittingAuthorized),
    seats: publicSeats.filter(s => activeHouse === 'JOINT_SITTING' || s['house'] === activeHouse),
  };
}

// ── Super Admin Parliamentary Command Centre Controls ──

export async function setSansadPublicVisibility(
  idToken: string,
  visibility: SansadPublicVisibility
) {
  const admin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const prev = await getSansadSettings(db);

  await db.collection('sansadSettings').updateOne(
    { key: 'global' },
    { $set: { publicVisibility: visibility, updatedAt: new Date().toISOString(), updatedBy: admin.email } }
  );
  const version = await bumpStateVersion(db, admin.email);

  await appendAuditLog(db, {
    collection: 'sansadSettings',
    documentId: 'global',
    action: `Sansad Live visibility changed to ${visibility}`,
    adminEmail: admin.email,
    previousState: prev.publicVisibility,
    newState: visibility,
  });

  return { success: true, publicVisibility: visibility, stateVersion: version };
}

export async function setParticipantPortalStatus(idToken: string, enabled: boolean) {
  const admin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const prev = await getSansadSettings(db);

  await db.collection('sansadSettings').updateOne(
    { key: 'global' },
    { $set: { participantPortalEnabled: Boolean(enabled), updatedAt: new Date().toISOString(), updatedBy: admin.email } }
  );
  const version = await bumpStateVersion(db, admin.email);

  await appendAuditLog(db, {
    collection: 'sansadSettings',
    documentId: 'global',
    action: `Participant portal ${enabled ? 'ENABLED' : 'DISABLED'}`,
    adminEmail: admin.email,
    previousState: prev.participantPortalEnabled,
    newState: Boolean(enabled),
  });

  return { success: true, participantPortalEnabled: Boolean(enabled), stateVersion: version };
}

export async function setHouseAccessConfiguration(
  idToken: string,
  params: {
    houseAccessMode: HouseAccessMode;
    jointSittingAuthorized: boolean;
    jointSittingPresidingOfficer?: { email: string; name: string; title: string } | null;
  }
) {
  const admin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const prev = await getSansadSettings(db);

  if (params.houseAccessMode === 'JOINT_SITTING' && !params.jointSittingAuthorized) {
    throw new Error('VALIDATION_ERROR: Joint sitting requires explicit procedural authorisation.');
  }

  await db.collection('sansadSettings').updateOne(
    { key: 'global' },
    {
      $set: {
        houseAccessMode: params.houseAccessMode,
        jointSittingAuthorized: Boolean(params.jointSittingAuthorized),
        jointSittingPresidingOfficer: params.jointSittingPresidingOfficer || null,
        updatedAt: new Date().toISOString(),
        updatedBy: admin.email,
      },
    }
  );
  const version = await bumpStateVersion(db, admin.email);

  await appendAuditLog(db, {
    collection: 'sansadSettings',
    documentId: 'global',
    action: `House access mode set to ${params.houseAccessMode}`,
    adminEmail: admin.email,
    previousState: { mode: prev.houseAccessMode, joint: prev.jointSittingAuthorized },
    newState: { mode: params.houseAccessMode, joint: Boolean(params.jointSittingAuthorized) },
  });

  return { success: true, stateVersion: version };
}

export async function setEmergencyVotingSuspension(
  idToken: string,
  suspended: boolean,
  reason: string
) {
  const admin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const cleanReason = assertSafeString(reason, 'Suspension reason', 300);

  await db.collection('sansadSettings').updateOne(
    { key: 'global' },
    { $set: { emergencyVotingSuspended: Boolean(suspended), updatedAt: new Date().toISOString(), updatedBy: admin.email } }
  );
  const version = await bumpStateVersion(db, admin.email);

  await appendAuditLog(db, {
    collection: 'sansadSettings',
    documentId: 'global',
    action: `Emergency voting suspension ${suspended ? 'ACTIVATED' : 'LIFTED'}`,
    adminEmail: admin.email,
    reason: cleanReason,
  });

  return { success: true, emergencyVotingSuspended: Boolean(suspended), stateVersion: version };
}

export async function updateAdminPermissionsAndPresidingRole(
  idToken: string,
  targetEmail: string,
  permissions: AdminPermission[],
  presidingRole: PresidingRole,
  presidingTitle?: string
) {
  const superAdmin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const cleanEmail = targetEmail.trim().toLowerCase();

  const validPerms = permissions.filter((p) => (ADMIN_PERMISSIONS as readonly string[]).includes(p) && p !== 'PARTICIPANT_CREDENTIAL_GEN' && p !== 'AWARD_PUBLICATION');
  const cleanTitle = sanitizePlainText(presidingTitle || '', 120);

  const existing = await db.collection('adminUsers').findOne({ email: cleanEmail });
  if (!existing) {
    throw new Error(`NOT_FOUND: Administrator ${cleanEmail} does not exist`);
  }

  await db.collection('adminUsers').updateOne(
    { email: cleanEmail },
    {
      $set: {
        permissions: validPerms,
        presidingRole,
        presidingTitle: cleanTitle,
        updatedAt: new Date().toISOString(),
        updatedBy: superAdmin.email,
      },
    }
  );
  await bumpStateVersion(db, superAdmin.email);

  await appendAuditLog(db, {
    collection: 'adminUsers',
    documentId: cleanEmail,
    action: `Updated permissions and presiding role for ${cleanEmail}`,
    adminEmail: superAdmin.email,
    previousState: { permissions: existing['permissions'] || [], presidingRole: existing['presidingRole'] || 'NONE' },
    newState: { permissions: validPerms, presidingRole },
  });

  return { success: true };
}

// ── Instant MP Search ──

export async function searchParticipantsDirectory(
  idToken: string,
  query: string,
  options: { houseFilter?: string; blocFilter?: string; limit?: number } = {}
) {
  await requireAdminPermission(idToken, 'MP_SEARCH').catch(async () => {
    return requirePresidingOfficer(idToken);
  });

  const db = await getMongoDb();
  await requireRateLimit({
    key: `mp-search:${query.slice(0, 12)}`,
    maxRequests: 120,
    windowMs: 60_000,
    db,
  });

  const settings = await getSansadSettings(db);
  const activeHouse = activeHouseFromMode(settings.houseAccessMode);

  const filter: Record<string, any> = {};
  if (options.houseFilter && options.houseFilter !== 'ALL') {
    filter['house'] = options.houseFilter;
  }
  if (options.blocFilter && options.blocFilter !== 'ALL') {
    filter['bloc'] = options.blocFilter;
  }

  const trimmed = sanitizePlainText(query, 100);
  if (trimmed) {
    const escaped = escapeRegex(trimmed);
    const regex = new RegExp(escaped, 'i');
    const numericSeat = Number(trimmed);
    const orClauses: any[] = [
      { fullName: regex },
      { participantId: regex },
      { partyName: regex },
      { partyAbbreviation: regex },
      { bloc: regex },
      { portfolio: regex },
      { constituency: regex },
      { state: regex },
      { house: regex },
    ];
    if (!Number.isNaN(numericSeat) && numericSeat > 0) {
      orClauses.push({ seatNumber: numericSeat });
    }
    filter['$or'] = orClauses;
  }

  const limit = Math.min(125, Math.max(1, options.limit || 50));
  const docs = await db
    .collection('participants')
    .find(filter)
    .sort({ house: 1, seatNumber: 1 })
    .limit(limit)
    .toArray();

  const nowMs = Date.now();
  const mapped = docs.map((d) => {
    const lastActiveMs = d['lastActiveAt'] ? Date.parse(String(d['lastActiveAt'])) : 0;
    const isOnline = lastActiveMs > 0 && nowMs - lastActiveMs <= ONLINE_THRESHOLD_MS;
    const isEligibleForActiveHouse =
      activeHouse === 'JOINT_SITTING' || d['house'] === activeHouse;
    return {
      participantId: d['participantId'],
      fullName: d['fullName'],
      photoId: d['photoId'] || null,
      house: d['house'],
      seatNumber: d['seatNumber'],
      partyName: d['partyName'],
      partyAbbreviation: d['partyAbbreviation'] || null,
      partyLogoId: d['partyLogoId'] || null,
      bloc: d['bloc'],
      portfolio: d['portfolio'],
      constituency: d['constituency'],
      state: d['state'],
      credentialStatus: d['credentialStatus'],
      accountStatus: d['accountStatus'],
      physicalAttendance: d['physicalAttendance'],
      isOnline,
      lastLoginAt: d['lastLoginAt'] || null,
      isEligibleForActiveHouse,
    };
  });

  // Prioritise active House MPs
  mapped.sort((a, b) => Number(b.isEligibleForActiveHouse) - Number(a.isEligibleForActiveHouse));
  return mapped;
}

// ── Participant Access & Attendance Monitor ──

export async function getAttendanceMonitor(idToken: string) {
  await requireAdminPermission(idToken, 'LOGIN_MONITORING').catch(async () => {
    return requireAdminPermission(idToken, 'ATTENDANCE_MGMT');
  });

  const db = await getMongoDb();

  const settings = await getSansadSettings(db);
  const activeHouse = activeHouseFromMode(settings.houseAccessMode);

  const [participants, openMotion] = await Promise.all([
    db.collection('participants').find({}).sort({ house: 1, seatNumber: 1 }).toArray(),
    db.collection('votingMotions').findOne({ status: 'VOTING_OPEN' }),
  ]);

  const votedSet = new Set<string>();
  if (openMotion) {
    const votes = await db
      .collection('acceptedVotes')
      .find({ motionId: openMotion._id.toString() }, { projection: { participantId: 1 } })
      .toArray();
    for (const v of votes) votedSet.add(String(v['participantId']));
  }

  const nowMs = Date.now();
  const rows = participants.map((p) => {
    const lastActiveMs = p['lastActiveAt'] ? Date.parse(String(p['lastActiveAt'])) : 0;
    const isOnline = lastActiveMs > 0 && nowMs - lastActiveMs <= ONLINE_THRESHOLD_MS;
    const eligible = activeHouse === 'JOINT_SITTING' || p['house'] === activeHouse;
    return {
      participantId: p['participantId'],
      fullName: p['fullName'],
      photoId: p['photoId'] || null,
      house: p['house'],
      seatNumber: p['seatNumber'],
      partyName: p['partyName'],
      partyAbbreviation: p['partyAbbreviation'] || null,
      partyLogoId: p['partyLogoId'] || null,
      bloc: p['bloc'],
      portfolio: p['portfolio'],
      credentialStatus: p['credentialStatus'],
      accountStatus: p['accountStatus'],
      firstLoginAt: p['firstLoginAt'] || null,
      lastLoginAt: p['lastLoginAt'] || null,
      loginCount: p['loginCount'] || 0,
      isOnline,
      lastActiveAt: p['lastActiveAt'] || null,
      lastLogoutAt: p['lastLogoutAt'] || null,
      physicalAttendance: p['physicalAttendance'] || 'ABSENT',
      hasVotedInActiveDivision: openMotion ? votedSet.has(String(p['participantId'])) : false,
      eligibleInActiveMode: eligible,
    };
  });

  const stats = {
    totalRegistered: rows.length,
    generatedAccounts: rows.filter((r) => r.credentialStatus === 'GENERATED').length,
    pendingAccounts: rows.filter((r) => r.credentialStatus !== 'GENERATED').length,
    loggedInCount: rows.filter((r) => r.loginCount > 0).length,
    neverLoggedInCount: rows.filter((r) => r.loginCount === 0).length,
    onlineCount: rows.filter((r) => r.isOnline).length,
    offlineCount: rows.filter((r) => !r.isOnline).length,
    presentCount: rows.filter((r) => r.physicalAttendance === 'PRESENT').length,
    absentCount: rows.filter((r) => r.physicalAttendance !== 'PRESENT').length,
    eligibleCount: rows.filter((r) => r.eligibleInActiveMode).length,
    votedCount: rows.filter((r) => r.hasVotedInActiveDivision).length,
    notVotedCount: rows.filter((r) => r.eligibleInActiveMode && !r.hasVotedInActiveDivision).length,
  };

  return { stats, rows, activeHouse, hasOpenDivision: Boolean(openMotion) };
}

export async function setParticipantPhysicalAttendance(
  idToken: string,
  participantId: string,
  status: 'PRESENT' | 'ABSENT'
) {
  const actor = await requireAdminPermission(idToken, 'ATTENDANCE_MGMT').catch(async () => {
    return requirePresidingOfficer(idToken);
  });

  const db = await getMongoDb();
  const now = new Date().toISOString();
  const res = await db.collection('participants').updateOne(
    { participantId: participantId.trim().toUpperCase() },
    {
      $set: {
        physicalAttendance: status,
        attendanceUpdatedAt: now,
        attendanceUpdatedBy: actor.email,
        updatedAt: now,
      },
    }
  );
  if (!res.matchedCount) throw new Error('NOT_FOUND: Participant not found');
  await bumpStateVersion(db, actor.email);

  await appendAuditLog(db, {
    collection: 'participants',
    documentId: participantId,
    action: `Physical attendance marked ${status} for ${participantId}`,
    adminEmail: actor.email,
    newState: status,
  });

  return { success: true };
}

// ── Live Proceedings, Speaker & Presiding Officer Controls ──

export async function updateParliamentarySession(
  idToken: string,
  house: HouseType,
  updates: {
    status?: SessionStatus;
    businessType?: BusinessType;
    currentTopic?: string;
    sessionTitle?: string;
  }
) {
  const actor = await requirePresidingOfficer(idToken, house);
  const db = await getMongoDb();
  const prev = await getOrCreateSession(db, house);

  const patch: Record<string, any> = {
    updatedAt: new Date().toISOString(),
    updatedBy: actor.email,
  };
  if (updates.status) patch['status'] = updates.status;
  if (updates.businessType) patch['businessType'] = updates.businessType;
  if (updates.currentTopic !== undefined) {
    patch['currentTopic'] = sanitizePlainText(updates.currentTopic, 300);
  }
  if (updates.sessionTitle !== undefined) {
    patch['sessionTitle'] = sanitizePlainText(updates.sessionTitle, 160);
  }

  await db.collection('parliamentarySessions').updateOne(
    { house },
    { $set: patch, $inc: { version: 1 } }
  );
  const sessionTitle = String(patch['sessionTitle'] || prev['sessionTitle']);
  await db.collection('parliamentaryActivities').insertOne({
    type:'SESSION_UPDATE', house, sessionTitle, isPublic:true, createdAt:patch['updatedAt'],
    title:sessionTitle, summary:[patch['status'] || prev['status'],patch['businessType'] || prev['businessType'],patch['currentTopic'] || prev['currentTopic']].filter(Boolean).join(' · ').replaceAll('_',' '),
  });
  await bumpStateVersion(db, actor.email);

  await appendAuditLog(db, {
    collection: 'parliamentarySessions',
    documentId: house,
    action: `Session updated for ${house}`,
    adminEmail: actor.email,
    previousState: { status: prev['status'], businessType: prev['businessType'] },
    newState: patch,
  });

  return { success: true };
}

export async function setRecognisedSpeaker(
  idToken: string,
  params: {
    house: HouseType;
    participantId: string;
    topic: string;
    durationSec: number;
  }
) {
  const actor = await requireAdminPermission(idToken, 'LIVE_SPEAKER_UPDATE').catch(async () => {
    return requirePresidingOfficer(idToken, params.house);
  });

  const db = await getMongoDb();
  const pid = params.participantId.trim().toUpperCase();
  const mp = await db.collection('participants').findOne({ participantId: pid });
  if (!mp) throw new Error(`NOT_FOUND: Participant ${pid} not found`);

  if (params.house !== 'JOINT_SITTING' && mp['house'] !== params.house) {
    throw new Error(`FORBIDDEN: ${pid} belongs to ${mp['house']}, not ${params.house}`);
  }

  const nowMs = Date.now();
  const durationSec = Math.min(3600, Math.max(30, Math.floor(params.durationSec || 180)));
  const cleanTopic = assertSafeString(params.topic, 'Discussion topic', 300);

  const speakerState = {
    participantId: pid,
    fullName: mp['fullName'],
    photoId: mp['photoId'] || null,
    partyName: mp['partyName'],
    partyAbbreviation: mp['partyAbbreviation'] || null,
    partyLogoId: mp['partyLogoId'] || null,
    bloc: mp['bloc'],
    portfolio: mp['portfolio'],
    constituency: mp['constituency'],
    state: mp['state'],
    house: mp['house'],
    seatNumber: mp['seatNumber'],
    topic: cleanTopic,
    startedAtMs: nowMs,
    durationSec,
    pausedAtMs: null,
    remainingSecOnPause: null,
    status: 'SPEAKING',
  };

  await getOrCreateSession(db, params.house);
  await db.collection('parliamentarySessions').updateOne(
    { house: params.house },
    {
      $set: {
        currentSpeaker: speakerState,
        currentTopic: cleanTopic,
        updatedAt: new Date(nowMs).toISOString(),
        updatedBy: actor.email,
      },
      $inc: { version: 1 },
    }
  );

  await db.collection('parliamentaryActivities').insertOne({
    house: params.house,
    type: 'SPEAKER_RECOGNISED',
    title: `${mp['fullName']} (${mp['partyAbbreviation'] || mp['partyName']}) recognised`,
    summary: cleanTopic,
    actorName: String(mp['fullName']),
    participantId: pid,
    isPublic: true,
    createdAt: new Date(nowMs).toISOString(),
    createdBy: actor.email,
  });

  await bumpStateVersion(db, actor.email);

  await appendAuditLog(db, {
    collection: 'parliamentarySessions',
    documentId: params.house,
    action: `Recognised speaker ${pid} (${mp['fullName']})`,
    adminEmail: actor.email,
    details: `Topic: ${cleanTopic} | Duration: ${durationSec}s`,
  });

  return { success: true, speaker: speakerState };
}

export async function controlSpeakerTimer(
  idToken: string,
  house: HouseType,
  action: 'PAUSE' | 'RESUME' | 'EXTEND' | 'END',
  extendSec = 60
) {
  const actor = await requirePresidingOfficer(idToken, house);
  const db = await getMongoDb();
  const session = await getOrCreateSession(db, house);
  const sp = session['currentSpeaker'] as any;
  if (!sp) throw new Error('VALIDATION_ERROR: No active speaker to control');

  const nowMs = Date.now();
  if (action === 'PAUSE' && sp.status === 'SPEAKING') {
    const elapsed = Math.floor((nowMs - sp.startedAtMs) / 1000);
    sp.remainingSecOnPause = Math.max(0, sp.durationSec - elapsed);
    sp.pausedAtMs = nowMs;
    sp.status = 'PAUSED';
  } else if (action === 'RESUME' && sp.status === 'PAUSED') {
    const remaining = sp.remainingSecOnPause ?? sp.durationSec;
    sp.startedAtMs = nowMs;
    sp.durationSec = remaining;
    sp.pausedAtMs = null;
    sp.remainingSecOnPause = null;
    sp.status = 'SPEAKING';
  } else if (action === 'EXTEND') {
    const add = Math.min(1800, Math.max(15, Math.floor(extendSec)));
    if (sp.status === 'PAUSED') {
      sp.remainingSecOnPause = (sp.remainingSecOnPause ?? 0) + add;
    } else {
      sp.durationSec += add;
    }
  } else if (action === 'END') {
    sp.status = 'ENDED';
    sp.pausedAtMs = nowMs;
    sp.remainingSecOnPause = 0;
  }

  await db.collection('parliamentarySessions').updateOne(
    { house },
    {
      $set: { currentSpeaker: sp, updatedAt: new Date(nowMs).toISOString(), updatedBy: actor.email },
      $inc: { version: 1 },
    }
  );
  await bumpStateVersion(db, actor.email);

  return { success: true, speaker: sp };
}

export async function postParliamentaryAnnouncement(
  idToken: string,
  data: {
    title: string;
    body: string;
    targetType: 'PUBLIC' | 'ALL_PARTICIPANTS' | 'LOK_SABHA' | 'RAJYA_SABHA' | 'BLOC' | 'PARTICIPANT';
    targetValue?: string;
    priority?: 'NORMAL' | 'URGENT' | 'EMERGENCY';
  }
) {
  const actor = await requireAdminPermission(idToken, 'ANNOUNCEMENTS').catch(async () => {
    return requirePresidingOfficer(idToken);
  });

  const db = await getMongoDb();
  const title = assertSafeString(data.title, 'Announcement title', 160);
  const body = assertSafeString(data.body, 'Announcement body', 1500);
  const now = new Date().toISOString();

  const doc = {
    title,
    body,
    targetType: data.targetType,
    targetValue: data.targetValue ? sanitizePlainText(data.targetValue, 60) : null,
    priority: data.priority || 'NORMAL',
    isActive: true,
    createdBy: actor.email,
    createdAt: now,
  };

  const res = await db.collection('parliamentaryAnnouncements').insertOne(doc);
  await bumpStateVersion(db, actor.email);

  await appendAuditLog(db, {
    collection: 'parliamentaryAnnouncements',
    documentId: res.insertedId.toString(),
    action: `Published announcement "${title}" (${data.targetType})`,
    adminEmail: actor.email,
  });

  return { id: res.insertedId.toString(), ...doc };
}

export async function postParliamentaryActivity(
  idToken: string,
  data: { house: HouseType; type: string; title: string; summary: string; isPublic?: boolean }
) {
  const actor = await requireAdminPermission(idToken, 'PARLIAMENTARY_ACTIVITY_UPDATE').catch(async () => {
    return requirePresidingOfficer(idToken, data.house);
  });
  const db = await getMongoDb();
  const now = new Date().toISOString();
  const session = await db.collection('parliamentarySessions').findOne({house:data.house},{projection:{sessionTitle:1}});
  const doc = {
    sessionTitle:session?.['sessionTitle'],
    house: data.house,
    type: sanitizePlainText(data.type || 'PROCEEDING', 40),
    title: assertSafeString(data.title, 'Activity title', 180),
    summary: sanitizePlainText(data.summary, 600),
    isPublic: data.isPublic !== false,
    createdAt: now,
    createdBy: actor.email,
  };
  const res = await db.collection('parliamentaryActivities').insertOne(doc);
  await bumpStateVersion(db, actor.email);
  return { id: res.insertedId.toString(), ...doc };
}

// ── Speaking Requests & Points of Order ──

export async function submitParticipantSpeakingRequest(
  idToken: string,
  data: { category: SpeakingRequestCategory; topic: string; ruleReference?: string }
) {
  const db = await getMongoDb();
  const ctx = await requireParticipantByToken(idToken, { dbOverride: db });
  const pid = ctx.participant.participantId;

  await requireRateLimit({
    key: `speak-req:${pid}`,
    maxRequests: 5,
    windowMs: 5 * 60_000,
    db,
    message: 'RATE_LIMITED: Too many speaking requests submitted. Please wait before submitting another.',
  });

  const pendingCount = await db
    .collection('speakingRequests')
    .countDocuments({ participantId: pid, status: 'PENDING' });
  if (pendingCount >= 3) {
    throw new Error('VALIDATION_ERROR: You already have 3 pending speaking requests.');
  }

  const cleanTopic = assertSafeString(data.topic, 'Speaking topic', 300);
  const now = new Date().toISOString();

  if (data.category === 'POINT_OF_ORDER') {
    const poo = {
      participantId: pid,
      participantName: ctx.participant.fullName,
      partyName: ctx.participant.partyName,
      house: ctx.participant.house,
      ruleReference: sanitizePlainText(data.ruleReference || 'Procedural Rule', 120),
      reason: cleanTopic,
      status: 'PENDING',
      ruling: null,
      publicSummary: null,
      isPublicSummary: false,
      createdAt: now,
      resolvedAt: null,
      resolvedBy: null,
    };
    const res = await db.collection('pointsOfOrder').insertOne(poo);
    await bumpStateVersion(db, pid);
    return { id: res.insertedId.toString(), kind: 'POINT_OF_ORDER' };
  }

  const reqDoc = {
    participantId: pid,
    participantName: ctx.participant.fullName,
    partyName: ctx.participant.partyName,
    partyAbbreviation: ctx.participant.partyAbbreviation,
    bloc: ctx.participant.bloc,
    house: ctx.participant.house,
    seatNumber: ctx.participant.seatNumber,
    category: data.category,
    topic: cleanTopic,
    status: 'PENDING',
    chairNote: null,
    createdAt: now,
    updatedAt: now,
    reviewedBy: null,
  };
  const res = await db.collection('speakingRequests').insertOne(reqDoc);
  await bumpStateVersion(db, pid);
  return { id: res.insertedId.toString(), kind: 'SPEAKING_REQUEST' };
}

export async function reviewSpeakingRequest(
  idToken: string,
  requestId: string,
  house: HouseType,
  decision: 'APPROVED' | 'REJECTED' | 'DEFERRED' | 'COMPLETED',
  chairNote?: string
) {
  const actor = await requirePresidingOfficer(idToken, house);
  const db = await getMongoDb();
  const now = new Date().toISOString();
  const res = await db.collection('speakingRequests').updateOne(
    { _id: new ObjectId(requestId) },
    {
      $set: {
        status: decision,
        chairNote: sanitizePlainText(chairNote || '', 300),
        updatedAt: now,
        reviewedBy: actor.email,
      },
    }
  );
  if (!res.matchedCount) throw new Error('NOT_FOUND: Speaking request not found');
  await bumpStateVersion(db, actor.email);
  return { success: true };
}

export async function resolvePointOfOrder(
  idToken: string,
  pooId: string,
  house: HouseType,
  status: 'RECOGNISED' | 'UPHELD' | 'OVERRULED' | 'DISMISSED',
  ruling: string,
  publicSummary?: string
) {
  const actor = await requirePresidingOfficer(idToken, house);
  const db = await getMongoDb();
  const now = new Date().toISOString();
  const cleanRuling = assertSafeString(ruling, 'Chair ruling', 600);
  const cleanPublic = sanitizePlainText(publicSummary || '', 300);

  await db.collection('pointsOfOrder').updateOne(
    { _id: new ObjectId(pooId) },
    {
      $set: {
        status,
        ruling: cleanRuling,
        publicSummary: cleanPublic || null,
        isPublicSummary: Boolean(cleanPublic),
        resolvedAt: now,
        resolvedBy: actor.email,
      },
    }
  );

  if (cleanPublic) {
    await db.collection('parliamentaryActivities').insertOne({
      house,
      type: 'POINT_OF_ORDER_RULING',
      title: `Chair Ruling on Point of Order (${status})`,
      summary: cleanPublic,
      isPublic: true,
      createdAt: now,
      createdBy: actor.email,
    });
  }

  await bumpStateVersion(db, actor.email);
  return { success: true };
}

// ── Amendments ──

export async function submitParticipantAmendment(
  idToken: string,
  data: { billReference: string; clauseNumber: string; proposedText: string; justification: string }
) {
  const db = await getMongoDb();
  const ctx = await requireParticipantByToken(idToken, { dbOverride: db });
  const pid = ctx.participant.participantId;

  await requireRateLimit({
    key: `amendment:${pid}`,
    maxRequests: 10,
    windowMs: 10 * 60_000,
    db,
  });

  const now = new Date().toISOString();
  const count = await db.collection('amendments').countDocuments({});
  const amendmentCode = `AMD-${String(count + 1).padStart(4, '0')}`;
  const proposedText = assertSafeString(data.proposedText, 'Proposed amendment text', 2000);
  const justification = assertSafeString(data.justification, 'Justification', 1000);

  const doc = {
    amendmentCode,
    participantId: pid,
    participantName: ctx.participant.fullName,
    house: ctx.participant.house,
    billReference: assertSafeString(data.billReference, 'Bill reference', 160),
    clauseNumber: assertSafeString(data.clauseNumber, 'Clause number', 40),
    proposedText,
    justification,
    status: 'SUBMITTED' as AmendmentStatus,
    lockedForVoting: false,
    versionHistory: [
      {
        text: proposedText,
        justification,
        status: 'SUBMITTED',
        changedBy: pid,
        changedAt: now,
        note: 'Initial submission',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection('amendments').insertOne(doc);
  await bumpStateVersion(db, pid);
  return { id: res.insertedId.toString(), amendmentCode };
}

export async function reviewLegislativeAmendment(
  idToken: string,
  amendmentId: string,
  status: AmendmentStatus,
  note?: string
) {
  const actor = await requireAdminPermission(idToken, 'AMENDMENT_MGMT').catch(async () => {
    return requirePresidingOfficer(idToken);
  });
  const db = await getMongoDb();
  const existing = await db.collection('amendments').findOne({ _id: new ObjectId(amendmentId) });
  if (!existing) throw new Error('NOT_FOUND: Amendment not found');
  if (existing['lockedForVoting']) {
    throw new Error('IMMUTABLE: Amendment is locked for voting and cannot be modified');
  }

  const now = new Date().toISOString();
  const lockedForVoting = status === 'SCHEDULED' || status === 'ADOPTED' || status === 'REJECTED';

  await db.collection('amendments').updateOne(
    { _id: new ObjectId(amendmentId) },
    {
      $set: { status, lockedForVoting, updatedAt: now },
      $push: {
        versionHistory: {
          text: existing['proposedText'],
          justification: existing['justification'],
          status,
          changedBy: actor.email,
          changedAt: now,
          note: sanitizePlainText(note || `Status set to ${status}`, 300),
        },
      } as any,
    }
  );
  await bumpStateVersion(db, actor.email);
  return { success: true };
}

// ── Private Parliamentary Conduct (Chair / Super Admin only) ──

export async function recordConductDecision(
  idToken: string,
  data: {
    house: HouseType;
    participantId?: string;
    actionType:
      | 'CALL_FOR_ORDER'
      | 'WARNING'
      | 'WITHDRAW_REMARKS'
      | 'END_SPEECH'
      | 'REFER_ORGANISERS'
      | 'SUSPEND_PROCEEDINGS';
    reason: string;
  }
) {
  const actor = await requirePresidingOfficer(idToken, data.house);
  const db = await getMongoDb();
  const now = new Date().toISOString();
  const cleanReason = assertSafeString(data.reason, 'Conduct reason', 600);

  const doc = {
    house: data.house,
    participantId: data.participantId ? data.participantId.trim().toUpperCase() : null,
    actionType: data.actionType,
    reason: cleanReason,
    issuedBy: actor.email,
    issuedByRole: actor.presidingRole,
    createdAt: now,
  };

  const res = await db.collection('conductRecords').insertOne(doc);
  await appendAuditLog(db, {
    collection: 'conductRecords',
    documentId: res.insertedId.toString(),
    action: `Conduct action ${data.actionType} (${doc.participantId || data.house})`,
    adminEmail: actor.email,
    reason: cleanReason,
  });

  return { id: res.insertedId.toString(), success: true };
}

export function sanitizeQueryObjectCheck(payload: unknown) {
  assertNoMongoOperators(payload);
}

export async function getHouseProfiles(idToken: string) {
  await requireAdminPermission(idToken, 'LIVE_SPEAKER_UPDATE');
  const db = await getMongoDb();
  const [chairs, members] = await Promise.all([
    db.collection('parliamentarySessions').find({}, {projection:{_id:0,house:1,presidingOfficerName:1,presidingOfficerPhotoId:1}}).toArray(),
    db.collection('participants').find({}, {projection:{_id:0,participantId:1,fullName:1,photoId:1}}).sort({participantId:1}).toArray(),
  ]);
  return [
    ...(['LOK_SABHA','RAJYA_SABHA','JOINT_SITTING'] as const).map(id => {
      const chair = chairs.find(row => row['house'] === id);
      return {id, name:String(chair?.['presidingOfficerName'] || ''), photoId:chair?.['presidingOfficerPhotoId'] as string || null, chair:true};
    }),
    ...members.map(row => ({id:String(row['participantId']),name:String(row['fullName']),photoId:row['photoId'] as string || null,chair:false})),
  ];
}

export async function saveHouseProfile(idToken:string, profile:{id:string; name?:string; photoId?:string|null}) {
  const actor = await requireAdminPermission(idToken, 'LIVE_SPEAKER_UPDATE');
  const db = await getMongoDb();
  const {id, photoId} = profile;
  if (photoId && (!ObjectId.isValid(photoId) || !await db.collection('images.files').findOne({_id:new ObjectId(photoId)}, {projection:{_id:1}}))) throw new Error('Portrait upload could not be found.');
  const chair = ['LOK_SABHA','RAJYA_SABHA','JOINT_SITTING'].includes(id);
  if (chair) {
    const name = assertSafeString(profile.name || '', 'Presiding officer name', 100);
    await getOrCreateSession(db,id as HouseType);
    await db.collection('parliamentarySessions').updateOne({house:id},{$set:{
      presidingOfficerName:name,...(photoId !== undefined ? {presidingOfficerPhotoId:photoId} : {})
    }});
  } else {
    if (!/^YDS-(LS|RS)-[0-9]{3}$/.test(id) || photoId === undefined) throw new Error('Select an MP and a portrait.');
    const result = await db.collection('participants').updateOne({participantId:id},{$set:{photoId}});
    if (!result.matchedCount) throw new Error('MP is no longer on the roster.');
    await db.collection('parliamentarySessions').updateMany({'currentSpeaker.participantId':id},{$set:{'currentSpeaker.photoId':photoId}});
  }
  await bumpStateVersion(db,actor.email);
  await appendAuditLog(db,{collection:chair?'parliamentarySessions':'participants',documentId:id,action:'Updated live profile',adminEmail:actor.email});
  return {success:true};
}

/** Public archive reads use the same publication gate as the live feed. */
type ArchiveFilter = {kind: string; house: string; day: string; search: string; page: number; latestStages?:boolean; session?:string};
export async function readParliamentArchive(input:ArchiveFilter,idToken:string) {
  await getAdminContextByToken(idToken);
  return queryParliamentRecords(input);
}
export async function readDeclaredRoll(input:Pick<ArchiveFilter,'house'|'day'|'search'|'page'>) {
  return queryParliamentRecords({house:input.house,day:input.day,search:input.search,page:input.page,kind:'Division'});
}
async function queryParliamentRecords(input:ArchiveFilter) {
  const db = await getMongoDb();
  const settings = await getSansadSettings(db);
  if (!['LIVE','CONCLUDED','ARCHIVED'].includes(settings.publicVisibility)) return {rows: [], more: false};
  const sources = [
    {kind:'Proceeding', collection:'parliamentaryActivities', match:input.kind==='Proceeding'?{isPublic:true,type:{$nin:['SESSION_UPDATE','LEGISLATIVE_STAGE']}}:{isPublic:true}, date:'$createdAt', detail:'$summary'},
    {kind:'Legislation', collection:'parliamentaryActivities', match:{isPublic:true,type:'LEGISLATIVE_STAGE'}, date:'$createdAt', detail:'$summary'},
    {kind:'Session',collection:'parliamentaryActivities',match:{isPublic:true,type:'SESSION_UPDATE'},date:'$createdAt',detail:'$summary'},
    {kind:'Amendment',collection:'amendments',match:{status:'ADOPTED'},date:'$updatedAt',detail:'$proposedText'},
    {kind:'Division', collection:'votingMotions', match:{tally:{$type:'object'},status:{$in:['OFFICIALLY_DECLARED','ARCHIVED']}}, date:'$declaredAt', detail:'$question'},
    {kind:'Announcement', collection:'parliamentaryAnnouncements', match:{isActive:true,targetType:'PUBLIC'}, date:'$createdAt', detail:'$body'},
  ];
  if (input.house && !['LOK_SABHA','RAJYA_SABHA','JOINT_SITTING'].includes(input.house)) return {rows:[],more:false};
  const selected = sources.filter(s => input.kind ? input.kind === s.kind : !['Legislation','Session'].includes(s.kind));
  if (!selected.length) return {rows: [], more:false};
  const project = (s:typeof sources[number]) => [
    {$match:s.match},
    {$project:{_id:0,id:{$toString:'$_id'}, title:s.kind==='Amendment'?{$concat:['$amendmentCode',' · ','$billReference',' · Clause ','$clauseNumber']}:1, sessionTitle:1, house:1, detail:s.detail, date:s.date,
      kind: {$switch:{branches:[{case:{$eq:['$type','LEGISLATIVE_STAGE']},then:'Legislation'},{case:{$eq:['$type','SESSION_UPDATE']},then:'Session'}],default:s.kind}},
      tally:s.kind==='Division'?'$tally':'$$REMOVE', majorityType:s.kind==='Division'?'$majorityType':'$$REMOVE',motionCode:s.kind==='Division'?'$motionCode':'$$REMOVE'}},
  ];
  const pipeline: import('mongodb').Document[] = [...project(selected[0]!)];
  for (const source of selected.slice(1)) pipeline.push({$unionWith:{coll:source.collection,pipeline:project(source)}});
  if (input.session?.trim()) pipeline.push({$match:{$expr:{$gte:[{$indexOfCP:[{$toLower:{$ifNull:['$sessionTitle','']}},{$literal:input.session.trim().toLowerCase().slice(0,160)}]},0]}}});
  if (input.kind==='Legislation' && input.latestStages===true) pipeline.push({$sort:{date:-1,id:-1}},{$group:{_id:'$title',latest:{$first:'$$ROOT'}}},{$replaceWith:'$latest'});
  if (input.house) pipeline.push({$match:{house:input.house}});
  if (/^\d{4}-\d{2}-\d{2}$/.test(input.day)) pipeline.push({$match:{$expr:{$eq:[{$dateToString:{date:{$convert:{input:'$date',to:'date',onError:null,onNull:null}},timezone:'Asia/Kolkata',format:'%Y-%m-%d'}},input.day]}}});
  const term = String(input.search || '').trim().toLowerCase().slice(0,100);
  if (term) pipeline.push({$match:{$expr:{$gte:[{$indexOfCP:[{$toLower:{$concat:[{$ifNull:['$title','']},' ',{$ifNull:['$detail','']},' ',{$ifNull:['$motionCode','']}]}},{$literal:term}]},0]}}});
  const page = Math.max(0,Math.min(10000,Math.trunc(Number(input.page)) || 0));
  pipeline.push({$sort:{date:-1,id:-1}},{$skip:page*25},{$limit:26});
  const records = await db.collection(selected[0]!.collection).aggregate(pipeline).toArray();
  return {rows:records.slice(0,25).map(r=>({id:String(r['id']),title:String(r['title']),house:String(r['house']||''),kind:String(r['kind']),detail:String(r['detail']||''),date:String(r['date']),majorityType:String(r['majorityType']||''),motionCode:String(r['motionCode']||''),tally:r['tally']})),more:records.length>25};
}
