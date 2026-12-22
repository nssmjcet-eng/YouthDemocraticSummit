import { ownerIdentity } from './owner.server';
import type { Db } from 'mongodb';
import { getMongoDb } from './mongo-client';
import {
  createParticipantFirebaseAccount,
  resetParticipantFirebasePassword,
  setParticipantFirebaseDisabled,
  verifyIdTokenServer,
} from './firebase-admin';
import {
  generateSecurePassword,
  hashIdentifier,
  requireRateLimit,
  sanitizePlainText,
} from './rate-limit';
import {
  appendAuditLog,
  bumpStateVersion,
  getSansadSettings,
  syncParticipantsFromAcceptedTeams,
  type SansadSettingsDoc,
} from './sansad-db';
import {
  ADMIN_PERMISSIONS,
  normalizeParticipantId,
  participantIdToInternalEmail,
  type AdminPermission,
  type HouseType,
  type ParticipantRecord,
  type PresidingRole,
} from '@/types/sansad';

export interface VerifiedAdminContext {
  uid: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN';
  isSuperAdmin: boolean;
  permissions: AdminPermission[];
  presidingRole: PresidingRole;
  presidingTitle: string;
  photoId: string | null;
}

export interface VerifiedParticipantContext {
  uid: string;
  participant: ParticipantRecord;
  settings: SansadSettingsDoc;
  canVoteInActiveMode: boolean;
}

const heartbeatThrottle = new Map<string, number>();

export async function getAdminContextByToken(
  idToken: string,
  dbOverride?: Db
): Promise<VerifiedAdminContext> {
  const decoded = await verifyIdTokenServer(idToken, {checkRevoked:true, administrative:true});
  if (!decoded.email || !decoded.emailVerified || decoded.provider !== 'google.com') {
    throw new Error('UNAUTHORIZED: Verified Google email required for administrators');
  }
  const cleanEmail = decoded.email.trim().toLowerCase();
  const db = dbOverride || (await getMongoDb());

  if (ownerIdentity.matches(cleanEmail)) {
    const owners = db.collection('adminUsers');
    let doc = await owners.findOne({ email: cleanEmail });
    if (!doc) {
      await owners.updateOne({email:cleanEmail}, {$setOnInsert:{
        email:cleanEmail, firebaseUid:decoded.uid, status:'ACTIVE', role:'SUPER_ADMIN',
        addedBy:'verified-google-login', addedAt:new Date().toISOString()
      }}, {upsert:true});
      doc = await owners.findOne({email:cleanEmail});
    }
    if (doc && !doc['firebaseUid']) {
      await owners.updateOne({_id:doc._id, firebaseUid:doc['firebaseUid'] ?? null}, {$set:{firebaseUid:decoded.uid}});
      doc = await owners.findOne({email:cleanEmail});
    }
    if (!doc || doc['firebaseUid'] !== decoded.uid) throw new Error('UNAUTHORIZED: Owner identity mismatch');
    return {
      uid: decoded.uid,
      email: cleanEmail,
      role: 'SUPER_ADMIN',
      isSuperAdmin: true,
      permissions: [...ADMIN_PERMISSIONS],
      presidingRole: (doc?.['presidingRole'] as PresidingRole) || 'JOINT_PRESIDING_OFFICER',
      presidingTitle: (doc?.['presidingTitle'] as string) || 'Super Admin / Presiding Authority',
      photoId: (doc?.['photoId'] as string) || null,
    };
  }

  const adminDoc = await db.collection('adminUsers').findOne({ email: cleanEmail });
  if (!adminDoc || adminDoc['status'] !== 'ACTIVE' || adminDoc['role'] !== 'ADMIN' || (adminDoc['firebaseUid'] && adminDoc['firebaseUid'] !== decoded.uid)) {
    throw new Error('UNAUTHORIZED: Not an authorized administrator');
  }

  if (!adminDoc['firebaseUid']) {
    const bound = await db.collection('adminUsers').updateOne(
      { _id: adminDoc._id, role: 'ADMIN', status: 'ACTIVE', firebaseUid: null },
      { $set: { firebaseUid: decoded.uid } }
    );
    if (!bound.matchedCount && !await db.collection('adminUsers').findOne({
      _id: adminDoc._id, role: 'ADMIN', status: 'ACTIVE', firebaseUid: decoded.uid
    })) throw new Error('UNAUTHORIZED: Administrator identity mismatch');
  }

  const permissions: AdminPermission[] = Array.isArray(adminDoc['permissions'])
      ? (adminDoc['permissions'] as AdminPermission[])
      : [];

  return {
    uid: decoded.uid,
    email: cleanEmail,
    role: 'ADMIN',
    isSuperAdmin: false,
    permissions,
    presidingRole: (adminDoc['presidingRole'] as PresidingRole) || 'NONE',
    presidingTitle: (adminDoc['presidingTitle'] as string) || '',
    photoId: (adminDoc['photoId'] as string) || null,
  };
}

export async function requireAdminPermission(
  idToken: string,
  permission?: AdminPermission,
  dbOverride?: Db
): Promise<VerifiedAdminContext> {
  const ctx = await getAdminContextByToken(idToken, dbOverride);
  if (ctx.isSuperAdmin) return ctx;
  if (permission && !ctx.permissions.includes(permission)) {
    throw new Error(`FORBIDDEN: Missing required permission (${permission})`);
  }
  return ctx;
}

export async function requireSuperAdminContext(
  idToken: string,
  dbOverride?: Db
): Promise<VerifiedAdminContext> {
  const ctx = await getAdminContextByToken(idToken, dbOverride);
  if (!ctx.isSuperAdmin) {
    throw new Error('FORBIDDEN: Super Admin privileges required');
  }
  return ctx;
}

export async function requirePresidingOfficer(
  idToken: string,
  targetHouse?: HouseType,
  dbOverride?: Db
): Promise<VerifiedAdminContext> {
  const ctx = await getAdminContextByToken(idToken, dbOverride);
  if (ctx.isSuperAdmin) return ctx;

  if (ctx.presidingRole === 'NONE') {
    throw new Error('FORBIDDEN: Presiding Officer assignment required');
  }

  if (targetHouse === 'LOK_SABHA' && ctx.presidingRole !== 'SPEAKER_LOK_SABHA') {
    throw new Error('FORBIDDEN: Only the Speaker of Lok Sabha may control Lok Sabha proceedings');
  }
  if (targetHouse === 'RAJYA_SABHA' && ctx.presidingRole !== 'CHAIRMAN_RAJYA_SABHA') {
    throw new Error('FORBIDDEN: Only the Chairman of Rajya Sabha may control Rajya Sabha proceedings');
  }
  if (targetHouse === 'JOINT_SITTING' && ctx.presidingRole !== 'JOINT_PRESIDING_OFFICER') {
    throw new Error('FORBIDDEN: Only the designated Joint Sitting Presiding Officer may control Joint Sitting proceedings');
  }

  return ctx;
}

export function isParticipantAllowedInMode(
  participantHouse: 'LOK_SABHA' | 'RAJYA_SABHA',
  settings: SansadSettingsDoc
): { allowed: boolean; canVote: boolean; reason?: string } {
  if (!settings.participantPortalEnabled) {
    return { allowed: false, canVote: false, reason: 'PORTAL_DISABLED: Participant portal is currently closed.' };
  }

  switch (settings.houseAccessMode) {
    case 'LOCKED':
      return { allowed: false, canVote: false, reason: 'HOUSE_LOCKED: Parliamentary portal access is locked.' };
    case 'DAY_01_ORIENTATION':
      return { allowed: true, canVote: false };
    case 'DAY_02_LOK_SABHA':
      if (participantHouse !== 'LOK_SABHA') {
        return { allowed: false, canVote: false, reason: 'HOUSE_RESTRICTED: Active session is restricted to Lok Sabha MPs.' };
      }
      return { allowed: true, canVote: true };
    case 'DAY_03_RAJYA_SABHA':
      if (participantHouse !== 'RAJYA_SABHA') {
        return { allowed: false, canVote: false, reason: 'HOUSE_RESTRICTED: Active session is restricted to Rajya Sabha MPs.' };
      }
      return { allowed: true, canVote: true };
    case 'JOINT_SITTING':
      if (!settings.jointSittingAuthorized) {
        return { allowed: false, canVote: false, reason: 'JOINT_SITTING_UNAUTHORISED: Joint sitting is not authorised.' };
      }
      return { allowed: true, canVote: true };
    case 'EVENT_CONCLUDED':
      return { allowed: true, canVote: false };
    default:
      return { allowed: false, canVote: false, reason: 'HOUSE_LOCKED: Invalid access mode.' };
  }
}

export async function requireParticipantByToken(
  idToken: string,
  options: {
    requireVoting?: boolean;
    targetHouse?: HouseType;
    checkRevoked?: boolean;
    dbOverride?: Db;
  } = {}
): Promise<VerifiedParticipantContext> {
  const decoded = await verifyIdTokenServer(idToken, { checkRevoked: Boolean(options.checkRevoked) });
  const db = options.dbOverride || (await getMongoDb());

  const participant = (await db.collection('participants').findOne({
    firebaseUid: decoded.uid,
  })) as unknown as ParticipantRecord | null;

  if (!participant) {
    throw new Error('UNAUTHORIZED: Firebase account is not linked to an authorised MP record');
  }

  if (participant.accountStatus !== 'ACTIVE' || participant.credentialStatus === 'SUSPENDED') {
    throw new Error('ACCOUNT_SUSPENDED: Your parliamentary account has been suspended by an administrator');
  }

  const settings = await getSansadSettings(db);
  const access = isParticipantAllowedInMode(participant.house, settings);
  if (!access.allowed) {
    throw new Error(access.reason || 'FORBIDDEN: Parliamentary access denied');
  }

  if (options.targetHouse) {
    if (options.targetHouse === 'JOINT_SITTING') {
      if (!settings.jointSittingAuthorized || settings.houseAccessMode !== 'JOINT_SITTING') {
        throw new Error('FORBIDDEN: Joint sitting is not currently active');
      }
    } else if (participant.house !== options.targetHouse) {
      throw new Error(`FORBIDDEN: Cross-House access denied for ${participant.house} MP`);
    }
  }

  if (options.requireVoting) {
    if (settings.emergencyVotingSuspended) {
      throw new Error('VOTING_SUSPENDED: Electronic voting is temporarily suspended by the Super Admin');
    }
    if (!access.canVote) {
      throw new Error('VOTING_DISABLED: Electronic voting is not active in the current parliamentary mode');
    }
  }

  return {
    uid: decoded.uid,
    participant,
    settings,
    canVoteInActiveMode: access.canVote && !settings.emergencyVotingSuspended,
  };
}

export async function recordParticipantLogin(idToken: string, userAgent?: string) {
  const db = await getMongoDb();
  const ctx = await requireParticipantByToken(idToken, { dbOverride: db });
  const now = new Date().toISOString();

  await db.collection('participants').updateOne(
    { participantId: ctx.participant.participantId },
    {
      $set: {
        lastLoginAt: now,
        lastActiveAt: now,
        firstLoginAt: ctx.participant.firstLoginAt || now,
        updatedAt: now,
      },
      $inc: { loginCount: 1 },
    }
  );

  await db.collection('loginHistory').insertOne({
    participantId: ctx.participant.participantId,
    house: ctx.participant.house,
    eventType: 'LOGIN',
    timestamp: now,
    userAgent: sanitizePlainText(userAgent || '', 200),
  });

  return { success: true, participantId: ctx.participant.participantId, loggedInAt: now };
}

export async function recordParticipantLogout(idToken: string) {
  const db = await getMongoDb();
  const decoded = await verifyIdTokenServer(idToken);
  const now = new Date().toISOString();
  const p = await db.collection('participants').findOne({ firebaseUid: decoded.uid });
  if (!p) return { success: true };

  await db.collection('participants').updateOne(
    { participantId: p['participantId'] },
    { $set: { lastLogoutAt: now, updatedAt: now } }
  );

  await db.collection('loginHistory').insertOne({
    participantId: p['participantId'],
    house: p['house'],
    eventType: 'LOGOUT',
    timestamp: now,
  });

  return { success: true };
}

export async function heartbeatParticipantPresence(idToken: string) {
  const db = await getMongoDb();
  const ctx = await requireParticipantByToken(idToken, { dbOverride: db });
  const nowMs = await recordParticipantActivity(db, ctx.participant.participantId);
  return {
    ok: true,
    serverTime: nowMs,
    stateVersion: ctx.settings.stateVersion,
    houseAccessMode: ctx.settings.houseAccessMode,
    canVote: ctx.canVoteInActiveMode,
  };
}

export async function recordParticipantActivity(db: Db, pid: string) {
  const nowMs = Date.now();
  const lastWrite = heartbeatThrottle.get(pid) || 0;

  // Throttle MongoDB writes to at most once every 20 seconds per MP
  if (nowMs - lastWrite >= 20_000) {
    heartbeatThrottle.set(pid, nowMs);
    await db.collection('participants').updateOne(
      { participantId: pid },
      { $set: { lastActiveAt: new Date(nowMs).toISOString() } }
    );
  }

  return nowMs;
}

// ── Credential Generation & Management ──

export async function generateSingleParticipantCredential(
  idToken: string,
  rawParticipantId: string
) {
  const admin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  await requireRateLimit({
    key: `cred-gen:${admin.email}`,
    maxRequests: 60,
    windowMs: 60_000,
    db,
  });

  const participantId = normalizeParticipantId(rawParticipantId);
  const participant = await db.collection('participants').findOne({ participantId });
  if (!participant) {
    throw new Error(`NOT_FOUND: Participant ${participantId} does not exist. Sync roster first.`);
  }

  const internalEmail = participantIdToInternalEmail(participantId);
  const temporaryPassword = generateSecurePassword(18);
  const now = new Date().toISOString();

  let firebaseUid: string;
  try {
    const created = await createParticipantFirebaseAccount({
      email: internalEmail,
      password: temporaryPassword,
      displayName: `${participant['fullName']} (${participantId})`,
    });
    firebaseUid = created.uid;
  } catch (err: any) {
    await db.collection('participants').updateOne(
      { participantId },
      { $set: { credentialStatus: 'FAILED_RECONCILE', updatedAt: now } }
    );
    await appendAuditLog(db, {
      collection: 'participants',
      documentId: participantId,
      action: 'Participant credential generation failed',
      adminEmail: admin.email,
      outcome: 'FAILURE',
      reason: err?.message || 'Firebase Admin error',
    });
    throw err;
  }

  await db.collection('participants').updateOne(
    { participantId },
    {
      $set: {
        firebaseUid,
        internalEmail,
        credentialStatus: 'GENERATED',
        accountStatus: 'ACTIVE',
        updatedAt: now,
      },
    }
  );

  await appendAuditLog(db, {
    collection: 'participants',
    documentId: participantId,
    action: `Generated credential for ${participantId} (${participant['fullName']})`,
    adminEmail: admin.email,
    details: `House: ${participant['house']} | Seat: ${participant['seatNumber']} | Party: ${participant['partyName']}`,
    outcome: 'SUCCESS',
  });

  // Return temporaryPassword ONLY ONCE in the immediate response — never stored in DB or logs
  return {
    participantId,
    fullName: participant['fullName'] as string,
    house: participant['house'] as 'LOK_SABHA' | 'RAJYA_SABHA',
    seatNumber: participant['seatNumber'] as number,
    partyName: participant['partyName'] as string,
    bloc: participant['bloc'] as string,
    temporaryPassword,
    loginUrl: '/participants',
    generatedAt: now,
  };
}

export async function bulkGenerateParticipantCredentials(
  idToken: string,
  scope: 'LOK_SABHA' | 'RAJYA_SABHA' | 'ALL' | 'MISSING' | 'SELECTED',
  selectedIds?: string[]
) {
  const admin = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  await syncParticipantsFromAcceptedTeams(db);

  const filter: Record<string, any> = {};
  if (scope === 'LOK_SABHA') filter['house'] = 'LOK_SABHA';
  else if (scope === 'RAJYA_SABHA') filter['house'] = 'RAJYA_SABHA';
  else if (scope === 'MISSING') filter['credentialStatus'] = { $in: ['PENDING', 'FAILED_RECONCILE'] };
  else if (scope === 'SELECTED') {
    const cleanIds = (selectedIds || []).map(normalizeParticipantId).slice(0, 125);
    filter['participantId'] = { $in: cleanIds };
  }

  const targets = await db
    .collection('participants')
    .find(filter)
    .sort({ house: 1, seatNumber: 1 })
    .toArray();

  const results: Array<{
    participantId: string;
    fullName: string;
    house: string;
    seatNumber: number;
    partyName: string;
    status: 'GENERATED' | 'SKIPPED' | 'FAILED';
    temporaryPassword?: string;
    error?: string;
  }> = [];

  for (const p of targets) {
    const pid = p['participantId'] as string;
    if (scope !== 'SELECTED' && p['credentialStatus'] === 'GENERATED' && p['firebaseUid']) {
      results.push({
        participantId: pid,
        fullName: p['fullName'] as string,
        house: p['house'] as string,
        seatNumber: p['seatNumber'] as number,
        partyName: p['partyName'] as string,
        status: 'SKIPPED',
      });
      continue;
    }

    const tempPassword = generateSecurePassword(18);
    const internalEmail = participantIdToInternalEmail(pid);
    const now = new Date().toISOString();

    try {
      const created = await createParticipantFirebaseAccount({
        email: internalEmail,
        password: tempPassword,
        displayName: `${p['fullName']} (${pid})`,
      });
      await db.collection('participants').updateOne(
        { participantId: pid },
        {
          $set: {
            firebaseUid: created.uid,
            internalEmail,
            credentialStatus: 'GENERATED',
            accountStatus: 'ACTIVE',
            updatedAt: now,
          },
        }
      );
      results.push({
        participantId: pid,
        fullName: p['fullName'] as string,
        house: p['house'] as string,
        seatNumber: p['seatNumber'] as number,
        partyName: p['partyName'] as string,
        status: 'GENERATED',
        temporaryPassword: tempPassword,
      });
    } catch (err: any) {
      await db.collection('participants').updateOne(
        { participantId: pid },
        { $set: { credentialStatus: 'FAILED_RECONCILE', updatedAt: now } }
      );
      results.push({
        participantId: pid,
        fullName: p['fullName'] as string,
        house: p['house'] as string,
        seatNumber: p['seatNumber'] as number,
        partyName: p['partyName'] as string,
        status: 'FAILED',
        error: err?.message || 'Provisioning failed',
      });
    }
  }

  await appendAuditLog(db, {
    collection: 'participants',
    documentId: `BULK-${scope}`,
    action: `Bulk credential generation (${scope})`,
    adminEmail: admin.email,
    details: `Total: ${targets.length}, Generated: ${results.filter((r) => r.status === 'GENERATED').length}, Skipped: ${results.filter((r) => r.status === 'SKIPPED').length}, Failed: ${results.filter((r) => r.status === 'FAILED').length}`,
  });

  return { total: targets.length, results };
}

export async function resetParticipantCredentialPassword(
  idToken: string,
  rawParticipantId: string
) {
  const admin = await requireAdminPermission(idToken, 'PASSWORD_RESET');
  const db = await getMongoDb();
  await requireRateLimit({
    key: `pwd-reset:${admin.email}`,
    maxRequests: 30,
    windowMs: 60_000,
    db,
  });

  const participantId = normalizeParticipantId(rawParticipantId);
  const participant = await db.collection('participants').findOne({ participantId });
  if (!participant || !participant['firebaseUid']) {
    throw new Error(`NOT_FOUND: Participant ${participantId} does not have an active Firebase account yet`);
  }

  const temporaryPassword = generateSecurePassword(18);
  await resetParticipantFirebasePassword(participant['firebaseUid'] as string, temporaryPassword);

  await appendAuditLog(db, {
    collection: 'participants',
    documentId: participantId,
    action: `Reset password for ${participantId}`,
    adminEmail: admin.email,
    outcome: 'SUCCESS',
  });

  return {
    participantId,
    fullName: participant['fullName'] as string,
    house: participant['house'] as 'LOK_SABHA' | 'RAJYA_SABHA',
    temporaryPassword,
    loginUrl: '/participants',
    resetAt: new Date().toISOString(),
  };
}

export async function updateParticipantAccountStatus(
  idToken: string,
  rawParticipantId: string,
  status: 'ACTIVE' | 'SUSPENDED',
  reason?: string
) {
  const admin = await requireAdminPermission(idToken, 'PARTICIPANT_ACCOUNT_MGMT');
  const db = await getMongoDb();
  const participantId = normalizeParticipantId(rawParticipantId);
  const participant = await db.collection('participants').findOne({ participantId });
  if (!participant) {
    throw new Error(`NOT_FOUND: Participant ${participantId} not found`);
  }

  if (participant['firebaseUid']) {
    await setParticipantFirebaseDisabled(participant['firebaseUid'] as string, status === 'SUSPENDED');
  }

  const now = new Date().toISOString();
  await db.collection('participants').updateOne(
    { participantId },
    {
      $set: {
        accountStatus: status,
        credentialStatus: status === 'SUSPENDED' ? 'SUSPENDED' : participant['firebaseUid'] ? 'GENERATED' : 'PENDING',
        updatedAt: now,
      },
    }
  );
  await bumpStateVersion(db, admin.email);

  await appendAuditLog(db, {
    collection: 'participants',
    documentId: participantId,
    action: `Participant ${participantId} account set to ${status}`,
    adminEmail: admin.email,
    reason: sanitizePlainText(reason || '', 300),
    previousState: participant['accountStatus'],
    newState: status,
  });

  return { success: true, participantId, status };
}

export async function recordFailedParticipantLogin(rawParticipantId: string, ipHashInput = 'unknown') {
  const db = await getMongoDb();
  const key = `mp-login-fail:${hashIdentifier(ipHashInput)}:${normalizeParticipantId(rawParticipantId)}`;
  await requireRateLimit({
    key,
    maxRequests: 8,
    windowMs: 5 * 60_000,
    db,
    message: 'RATE_LIMITED: Too many failed login attempts. Please wait a few minutes or contact an administrator.',
  });

  await db.collection('securityLogs').insertOne({
    category: 'AUTH_FAILURE',
    severity: 'LOW',
    actor: normalizeParticipantId(rawParticipantId),
    details: 'Failed participant login attempt',
    timestamp: new Date().toISOString(),
  });
}
