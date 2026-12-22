import { requireJudge } from './judges';
import { ObjectId, type Db } from 'mongodb';
import { getMongoDb } from './mongo-client';
import {
  requireAdminPermission,
  requireParticipantByToken,
  requirePresidingOfficer,
  requireSuperAdminContext,
} from './sansad-auth';
import {
  assertSafeString,
  generateReceiptId,
  requireRateLimit,
  sanitizePlainText,
} from './rate-limit';
import { appendAuditLog, bumpStateVersion } from './sansad-db';
import {
  QUORUM_FRAMEWORK,
  type HouseType,
  type MajorityType,
  type MotionStatus,
  type MotionType,
  type VoteChoice,
} from '@/types/sansad';

export interface DivisionTallyResult {
  eligibleCount: number;
  aye: number;
  no: number;
  abstain: number;
  totalVotes: number;
  notVoted: number;
  participationPct: number;
  presentAndVoting: number;
  quorumRequired: number;
  quorumSatisfied: boolean;
  outcome: 'CARRIED' | 'NEGATIVED' | 'TIED' | 'QUORUM_NOT_MET';
}

export function computeDivisionTally(params: {
  eligibleCount: number;
  aye: number;
  no: number;
  abstain: number;
  majorityType: MajorityType;
  house: HouseType;
  physicallyPresentCount: number;
  castingVoteChoice?: 'AYE' | 'NO' | null;
}): DivisionTallyResult {
  const {
    eligibleCount,
    aye,
    no,
    abstain,
    majorityType,
    house,
    physicallyPresentCount,
    castingVoteChoice,
  } = params;

  const totalVotes = aye + no + abstain;
  const notVoted = Math.max(0, eligibleCount - totalVotes);
  const participationPct =
    eligibleCount > 0 ? Math.round((totalVotes / eligibleCount) * 1000) / 10 : 0;
  const presentAndVoting = aye + no; // Abstentions excluded from Ayes/Noes per parliamentary rules
  const quorumRequired = QUORUM_FRAMEWORK[house].required;
  const quorumSatisfied = physicallyPresentCount >= quorumRequired;

  const effectiveAye = aye + (castingVoteChoice === 'AYE' ? 1 : 0);
  const effectiveNo = no + (castingVoteChoice === 'NO' ? 1 : 0);

  let outcome: DivisionTallyResult['outcome'] = 'NEGATIVED';
  if (majorityType === 'SIMPLE_PRESENT_AND_VOTING') {
    if (effectiveAye === effectiveNo) {
      outcome = 'TIED';
    } else if (effectiveAye > effectiveNo) {
      outcome = 'CARRIED';
    } else {
      outcome = 'NEGATIVED';
    }
  } else if (majorityType === 'ABSOLUTE') {
    const threshold = Math.floor(eligibleCount / 2) + 1;
    outcome = effectiveAye >= threshold ? 'CARRIED' : 'NEGATIVED';
  } else if (majorityType === 'SPECIAL_TWO_THIRDS') {
    const twoThirds = Math.ceil(((effectiveAye + effectiveNo) * 2) / 3);
    const absThreshold = Math.floor(eligibleCount / 2) + 1;
    outcome =
      effectiveAye >= absThreshold && effectiveAye + effectiveNo > 0 && effectiveAye >= twoThirds
        ? 'CARRIED'
        : 'NEGATIVED';
  }

  return {
    eligibleCount,
    aye,
    no,
    abstain,
    totalVotes,
    notVoted,
    participationPct,
    presentAndVoting,
    quorumRequired,
    quorumSatisfied,
    outcome,
  };
}

export async function createVotingMotion(
  idToken: string,
  data: {
    title: string;
    question: string;
    description?: string;
    billReference?: string;
    amendmentReference?: string;
    clauseNumber?: string;
    house: HouseType;
    motionType: MotionType;
    majorityType?: MajorityType;
    durationSec?: number;
    instructions?: string;
  }
) {
  const actor = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const count = await db.collection('votingMotions').countDocuments({});
  const motionCode = `DIV-${String(count + 1).padStart(4, '0')}`;
  const now = new Date().toISOString();

  const doc = {
    motionCode,
    title: assertSafeString(data.title, 'Motion title', 200),
    question: assertSafeString(data.question, 'Motion question', 600),
    description: sanitizePlainText(data.description || '', 1500),
    billReference: sanitizePlainText(data.billReference || '', 160),
    amendmentReference: sanitizePlainText(data.amendmentReference || '', 80),
    clauseNumber: sanitizePlainText(data.clauseNumber || '', 40),
    house: data.house,
    motionType: data.motionType,
    majorityType: data.majorityType || ('SIMPLE_PRESENT_AND_VOTING' as MajorityType),
    durationSec: Math.min(1800, Math.max(30, Math.floor(data.durationSec || 120))),
    instructions: sanitizePlainText(
      data.instructions || 'Select Aye, No, or Abstain and confirm your electronic division vote.',
      400
    ),
    status: 'DRAFT' as MotionStatus,
    openedAt: null,
    closesAt: null,
    closedAt: null,
    declaredAt: null,
    cancelledReason: null,
    castingVote: null,
    eligibleCount: 0,
    tally: null,
    createdBy: actor.email,
    approvedBy: null,
    declaredBy: null,
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection('votingMotions').insertOne(doc);
  await bumpStateVersion(db, actor.email);
  await appendAuditLog(db, {
    collection: 'votingMotions',
    documentId: res.insertedId.toString(),
    action: `Created voting motion ${motionCode}: ${doc.title}`,
    adminEmail: actor.email,
  });

  return { id: res.insertedId.toString(), ...doc };
}

export async function transitionMotionToReadyOrApproved(
  idToken: string,
  motionId: string,
  targetStatus: 'READY_FOR_APPROVAL' | 'APPROVED'
) {
  const db = await getMongoDb();
  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) throw new Error('NOT_FOUND: Motion not found');

  if (targetStatus === 'READY_FOR_APPROVAL') {
    await requireAdminPermission(idToken, 'MOTION_PREPARATION').catch(async () => {
      return requirePresidingOfficer(idToken, motion['house'] as HouseType);
    });
    if (motion['status'] !== 'DRAFT') {
      throw new Error('VALIDATION_ERROR: Only DRAFT motions can be marked ready for approval');
    }
    const transition = await db.collection('votingMotions').updateOne(
      { _id: new ObjectId(motionId), status: { $in: ['DRAFT'] } },
      { $set: { status: 'READY_FOR_APPROVAL', updatedAt: new Date().toISOString() } }
    );
    if (!transition.matchedCount) throw new Error('CONFLICT: This division has changed. Refresh its status.');
  } else {
    const chair = await requirePresidingOfficer(idToken, motion['house'] as HouseType);
    if (!['DRAFT', 'READY_FOR_APPROVAL'].includes(String(motion['status']))) {
      throw new Error('VALIDATION_ERROR: Motion cannot be approved from its current state');
    }
    const transition = await db.collection('votingMotions').updateOne(
      { _id: new ObjectId(motionId), status: { $in: ['DRAFT', 'READY_FOR_APPROVAL'] } },
      {
        $set: {
          status: 'APPROVED',
          approvedBy: chair.email,
          updatedAt: new Date().toISOString(),
        },
      }
    );
    if (!transition.matchedCount) throw new Error('CONFLICT: This division has changed. Refresh its status.');
  }

  await bumpStateVersion(db, 'motion-transition');
  return { success: true };
}

export async function openElectronicDivision(idToken: string, motionId: string, dbOverride?: Db) {
  const db = dbOverride || (await getMongoDb());
  const chair = await requireSuperAdminContext(idToken, db);
  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) throw new Error('NOT_FOUND: Voting motion not found');

  const house = motion['house'] as HouseType;


  if (!['APPROVED', 'READY_FOR_APPROVAL'].includes(String(motion['status']))) {
    throw new Error('VALIDATION_ERROR: Motion must be approved before opening electronic division');
  }

  // Ensure no other division is currently open for the same House
  const existingOpen = await db
    .collection('votingMotions')
    .findOne({ house, status: 'VOTING_OPEN' });
  if (existingOpen) {
    throw new Error('CONFLICT: Another electronic division is already open in this House');
  }

  // Freeze eligible voter roster snapshot
  const mpFilter: Record<string, any> = { accountStatus: 'ACTIVE' };
  if (house !== 'JOINT_SITTING') mpFilter['house'] = house;

  const eligibleMps = await db.collection('participants').find(mpFilter).toArray();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const durationSec = Number(motion['durationSec']) || 120;
  const closesAtMs = nowMs + durationSec * 1000;

  if (eligibleMps.length > 0) {
    const snapshots = eligibleMps.map((mp) => ({
      motionId,
      participantId: mp['participantId'],
      house: mp['house'],
      partyId: mp['partyId'] || null,
      bloc: mp['bloc'],
      seatNumber: mp['seatNumber'],
      createdAt: nowIso,
    }));
    await db
      .collection('eligibleVoterSnapshots')
      .insertMany(snapshots, { ordered: false })
      .catch(() => undefined);
  }

  const upd = await db.collection('votingMotions').updateOne(
    { _id: new ObjectId(motionId), status: { $in: ['APPROVED', 'READY_FOR_APPROVAL'] } },
    {
      $set: {
        status: 'VOTING_OPEN',
        openedAt: nowIso,
        openedAtMs: nowMs,
        closesAt: new Date(closesAtMs).toISOString(),
        closesAtMs,
        eligibleCount: eligibleMps.length,
        approvedBy: motion['approvedBy'] || chair.email,
        updatedAt: nowIso,
      },
    }
  );
  if (!upd.matchedCount) {
    throw new Error('CONFLICT: Division state changed concurrently');
  }

  await bumpStateVersion(db, chair.email);
  await appendAuditLog(db, {
    collection: 'votingMotions',
    documentId: motionId,
    action: `Opened Electronic Division ${motion['motionCode']} (${house})`,
    adminEmail: chair.email,
    details: `Eligible roster frozen: ${eligibleMps.length} MPs | Duration: ${durationSec}s`,
  });

  return { success: true, eligibleCount: eligibleMps.length, closesAtMs };
}

// Every acceptance touches the motion so that a concurrent close stays atomic.
// Queue only that short transaction locally to avoid a burst of conflicting writes.
const pendingVoteWrites = new Map<string, Promise<void>>();
async function commitVoteInOrder(key: string, write: () => Promise<void>) {
  const previous = pendingVoteWrites.get(key) ?? Promise.resolve();
  const current = previous.then(write);
  const settled = current.catch(() => undefined);
  pendingVoteWrites.set(key, settled);
  try {
    await current;
  } finally {
    if (pendingVoteWrites.get(key) === settled) pendingVoteWrites.delete(key);
  }
}

export async function submitElectronicVote(
  idToken: string,
  params: {
    motionId: string;
    choice: VoteChoice;
    idempotencyKey?: string;
    dbOverride?: Db;
  }
) {
  const db = params.dbOverride || (await getMongoDb());
  const { motionId, choice } = params;

  if (!['AYE', 'NO', 'ABSTAIN'].includes(choice)) {
    throw new Error('VALIDATION_ERROR: Invalid voting choice. Must be AYE, NO, or ABSTAIN.');
  }

  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) {
    throw new Error('NOT_FOUND: Electronic division not found');
  }
  if (motion['status'] === 'CANCELLED') {
    throw new Error('DIVISION_CANCELLED: This electronic division has been cancelled');
  }
  if (motion['status'] !== 'VOTING_OPEN') {
    throw new Error('DIVISION_CLOSED: Electronic division is not currently open for voting');
  }

  const nowMs = Date.now();
  if (motion['closesAtMs'] && nowMs > Number(motion['closesAtMs'])) {
    throw new Error('DIVISION_EXPIRED: The authoritative voting deadline has passed');
  }

  const house = motion['house'] as HouseType;
  const ctx = await requireParticipantByToken(idToken, {
    requireVoting: true,
    targetHouse: house,
    dbOverride: db,
  });

  const pid = ctx.participant.participantId;
  await requireRateLimit({
    key: `vote:${pid}`,
    maxRequests: 20,
    windowMs: 60_000,
    db,
    message: 'RATE_LIMITED: Too many vote requests. Please wait a moment.',
  });

  // Check frozen eligible voter snapshot
  const eligibleSnapshot = await db
    .collection('eligibleVoterSnapshots')
    .findOne({ motionId, participantId: pid });
  if (!eligibleSnapshot) {
    throw new Error('FORBIDDEN: You are not on the frozen eligible voter roster for this division');
  }

  // Idempotency check before insert
  const existingVote = await db.collection('acceptedVotes').findOne({ motionId, participantId: pid });
  if (existingVote) {
    if (
      (params.idempotencyKey && existingVote['idempotencyKey'] === params.idempotencyKey) ||
      existingVote['choice'] === choice
    ) {
      return {
        accepted: true,
        alreadyRecorded: true,
        receiptId: existingVote['receiptId'] as string,
        choice: existingVote['choice'] as VoteChoice,
        recordedAt: existingVote['recordedAt'] as string,
      };
    }
    throw new Error('DUPLICATE_VOTE: Your vote in this electronic division has already been recorded.');
  }

  // Serialize acceptance with closure on the motion document. Both writes commit together.
  const receiptId = generateReceiptId();
  let recordedAt = "";
  try {
    await commitVoteInOrder(motionId, () => db.client.withSession(session => session.withTransaction(async () => {
      const timestamp = Date.now();
      const gate = await db.collection("votingMotions").updateOne(
        { _id: new ObjectId(motionId), status: "VOTING_OPEN", closesAtMs: { $gt: timestamp } },
        { $inc: { acceptanceVersion: 1 } }, { session }
      );
      if (!gate.modifiedCount) throw new Error("DIVISION_CLOSED: Voting has ended.");
      recordedAt = new Date(timestamp).toISOString();
      await db.collection("acceptedVotes").insertOne({
        motionId, motionCode: motion["motionCode"], participantId: pid,
        house: ctx.participant.house, choice, receiptId,
        idempotencyKey: sanitizePlainText(params.idempotencyKey || "", 80) || null,
        recordedAt,
      }, { session });
    })));
  } catch (err: any) {
    // Handle concurrent duplicate key error (E11000) safely
    if (err?.code === 11000) {
      const raceVote = await db.collection('acceptedVotes').findOne({ motionId, participantId: pid });
      if (raceVote && raceVote['choice'] === choice) {
        return {
          accepted: true,
          alreadyRecorded: true,
          receiptId: raceVote['receiptId'] as string,
          choice: raceVote['choice'] as VoteChoice,
          recordedAt: raceVote['recordedAt'] as string,
        };
      }
      throw new Error('DUPLICATE_VOTE: Concurrent duplicate vote rejected by database integrity constraint.');
    }
    throw err;
  }

  await bumpStateVersion(db, pid);

  return {
    accepted: true,
    alreadyRecorded: false,
    receiptId,
    choice,
    recordedAt,
  };
}

export async function recomputeTallyFromAcceptedVotes(db: Db, motionId: string) {
  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) throw new Error('NOT_FOUND: Motion not found');

  const house = motion['house'] as HouseType;
  const [votes, presentCount] = await Promise.all([
    db.collection('acceptedVotes').find({ motionId }).toArray(),
    db
      .collection('participants')
      .countDocuments(
        house === 'JOINT_SITTING'
          ? { physicalAttendance: 'PRESENT' }
          : { house, physicalAttendance: 'PRESENT' }
      ),
  ]);

  let aye = 0;
  let no = 0;
  let abstain = 0;
  for (const v of votes) {
    if (v['choice'] === 'AYE') aye += 1;
    else if (v['choice'] === 'NO') no += 1;
    else if (v['choice'] === 'ABSTAIN') abstain += 1;
  }

  return computeDivisionTally({
    eligibleCount: Number(motion['eligibleCount']) || 0,
    aye,
    no,
    abstain,
    majorityType: (motion['majorityType'] as MajorityType) || 'SIMPLE_PRESENT_AND_VOTING',
    house,
    physicallyPresentCount: presentCount,
    castingVoteChoice: (motion['castingVote'] as any)?.choice || null,
  });
}

export async function closeElectronicDivision(idToken: string, motionId: string, dbOverride?: Db) {
  const db = dbOverride || (await getMongoDb());
  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) throw new Error('NOT_FOUND: Motion not found');

  const chair = await requirePresidingOfficer(idToken, motion['house'] as HouseType, db);
  if (motion['status'] !== 'VOTING_OPEN') {
    throw new Error('VALIDATION_ERROR: Only an open division can be closed');
  }

  const now = new Date().toISOString();
  await db.collection('votingMotions').updateOne(
    { _id: new ObjectId(motionId), status: 'VOTING_OPEN' },
    { $set: { status: 'VOTING_CLOSED', closedAt: now, updatedAt: now } }
  );

  const tally = await recomputeTallyFromAcceptedVotes(db, motionId);
  await db.collection('votingMotions').updateOne(
    { _id: new ObjectId(motionId) },
    { $set: { tally, updatedAt: new Date().toISOString() } }
  );

  await bumpStateVersion(db, chair.email);
  await appendAuditLog(db, {
    collection: 'votingMotions',
    documentId: motionId,
    action: `Closed Electronic Division ${motion['motionCode']}`,
    adminEmail: chair.email,
    newState: tally,
  });

  return { success: true, tally };
}

export async function verifyAndDeclareDivision(
  idToken: string,
  motionId: string,
  action: 'VERIFY' | 'DECLARE' | 'ARCHIVE',
  castingVoteChoice?: 'AYE' | 'NO',
  castingVoteReason?: string
) {
  const db = await getMongoDb();
  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) throw new Error('NOT_FOUND: Motion not found');

  const house = motion['house'] as HouseType;
  if (action === 'VERIFY') {
    const actor = await requireAdminPermission(idToken, 'VOTING_RESULT_VERIFICATION').catch(
      async () => requirePresidingOfficer(idToken, house, db)
    );
    const tally = await recomputeTallyFromAcceptedVotes(db, motionId);
    const transition = await db.collection('votingMotions').updateOne(
      { _id: new ObjectId(motionId), status: { $in: ['VOTING_CLOSED', 'VERIFIED'] } },
      { $set: { status: 'VERIFIED', tally, updatedAt: new Date().toISOString() } }
    );
    if (!transition.matchedCount) throw new Error('CONFLICT: This division has changed. Refresh its status.');
    await bumpStateVersion(db, actor.email);
    return { success: true, tally };
  }

  const chair = await requireSuperAdminContext(idToken, db);
  if (action === 'DECLARE') {
    if (!['VOTING_CLOSED', 'VERIFIED'].includes(String(motion['status']))) {
      throw new Error('VALIDATION_ERROR: Division must be closed or verified before official declaration');
    }

    let castingVoteDoc = motion['castingVote'] || null;
    const preTally = await recomputeTallyFromAcceptedVotes(db, motionId);
    if (preTally.outcome === 'TIED' && castingVoteChoice) {
      castingVoteDoc = {
        choice: castingVoteChoice,
        castBy: chair.email,
        castAt: new Date().toISOString(),
        reason: sanitizePlainText(castingVoteReason || 'Chair casting vote to break tie', 300),
      };
      await db.collection('votingMotions').updateOne(
        { _id: new ObjectId(motionId) },
        { $set: { castingVote: castingVoteDoc } }
      );
    }

    const finalTally = await recomputeTallyFromAcceptedVotes(db, motionId);
    const now = new Date().toISOString();
    const transition = await db.collection('votingMotions').updateOne(
      { _id: new ObjectId(motionId), status: { $in: ['VOTING_CLOSED', 'VERIFIED'] } },
      {
        $set: {
          status: 'OFFICIALLY_DECLARED',
          tally: finalTally,
          declaredAt: now,
          declaredBy: chair.email,
          updatedAt: now,
        },
      }
    );
    if (!transition.matchedCount) throw new Error('CONFLICT: This division has changed. Refresh its status.');

    await db.collection('parliamentaryActivities').insertOne({
      house,
      type: 'DIVISION_DECLARED',
      title: `Division ${motion['motionCode']} — ${finalTally.outcome}`,
      summary: `${motion['title']} (Ayes: ${finalTally.aye}, Noes: ${finalTally.no}, Abstain: ${finalTally.abstain})`,
      isPublic: true,
      createdAt: now,
      createdBy: chair.email,
    });

    await bumpStateVersion(db, chair.email);
    await appendAuditLog(db, {
      collection: 'votingMotions',
      documentId: motionId,
      action: `Officially declared Division ${motion['motionCode']} (${finalTally.outcome})`,
      adminEmail: chair.email,
      newState: finalTally,
    });

    return { success: true, tally: finalTally };
  }

  // ARCHIVE
  const transition = await db.collection('votingMotions').updateOne(
    { _id: new ObjectId(motionId), status: { $in: ['OFFICIALLY_DECLARED'] } },
    { $set: { status: 'ARCHIVED', updatedAt: new Date().toISOString() } }
  );
  if (!transition.matchedCount) throw new Error('CONFLICT: This division has changed. Refresh its status.');
  await bumpStateVersion(db, chair.email);
  return { success: true };
}

export async function cancelElectronicDivision(
  idToken: string,
  motionId: string,
  reason: string
) {
  const db = await getMongoDb();
  const motion = await db.collection('votingMotions').findOne({ _id: new ObjectId(motionId) });
  if (!motion) throw new Error('NOT_FOUND: Motion not found');

  const chair = await requirePresidingOfficer(idToken, motion['house'] as HouseType, db);
  const cleanReason = assertSafeString(reason, 'Cancellation reason', 400);
  const now = new Date().toISOString();

  const transition = await db.collection('votingMotions').updateOne(
    { _id: new ObjectId(motionId), status: { $in: ['DRAFT', 'READY_FOR_APPROVAL', 'APPROVED', 'VOTING_OPEN', 'VOTING_CLOSED', 'VERIFIED'] } },
    { $set: { status: 'CANCELLED', cancelledReason: cleanReason, updatedAt: now } }
  );
  if (!transition.matchedCount) throw new Error('CONFLICT: This division has changed. Refresh its status.');
  await bumpStateVersion(db, chair.email);
  await appendAuditLog(db, {
    collection: 'votingMotions',
    documentId: motionId,
    action: `Cancelled Division ${motion['motionCode']}`,
    adminEmail: chair.email,
    reason: cleanReason,
  });

  return { success: true };
}

// ── Evaluations & Award Shortlisting (Confidential to Judges & Super Admin) ──

export async function upsertEvaluationScore(
  idToken: string,
  data: {
    participantId: string;
    oratory: number;
    research: number;
    diplomacy: number;
    parliamentaryConduct: number;
    remarks?: string;
  }
) {
  const judge = await requireJudge(idToken);
  const db = await getMongoDb();
  const pid = data.participantId.trim().toUpperCase();
  if (!await db.collection('participants').findOne({participantId:pid}, {projection:{_id:1}})) throw Error('Select a member from the roster.');
  const score = (n:number) => {
    if (!Number.isInteger(n) || n<0 || n>25) throw Error('Scores must be whole numbers from 0 to 25.');
    return n;
  };

  const criteriaScores = {
    oratory: score(data.oratory),
    research: score(data.research),
    diplomacy: score(data.diplomacy),
    parliamentaryConduct: score(data.parliamentaryConduct),
  };
  const totalScore =
    criteriaScores.oratory +
    criteriaScores.research +
    criteriaScores.diplomacy +
    criteriaScores.parliamentaryConduct;
  const now = new Date().toISOString();

  await db.collection('evaluations').updateOne(
    { participantId: pid, judgeEmail: judge.email },
    {
      $set: {
        participantId: pid,
        judgeEmail: judge.email,
        criteriaScores,
        totalScore,
        remarks: sanitizePlainText(data.remarks || '', 500),
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await appendAuditLog(db, {
    collection: 'evaluations',
    documentId: `${pid}:${judge.email}`,
    action: `Recorded evaluation score for ${pid} (${totalScore}/100)`,
    adminEmail: judge.email,
  });

  return { success: true, totalScore };
}

export async function getEvaluationsAndShortlists(idToken: string) {
  await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const [evaluations, shortlists, participants] = await Promise.all([
    db.collection('evaluations').find({}).toArray(),
    db.collection('awardShortlists').find({}).toArray(),
    db
      .collection('participants')
      .find({}, { projection: { participantId: 1, fullName: 1, house: 1, partyName: 1, bloc: 1 } })
      .sort({ house: 1, seatNumber: 1 })
      .toArray(),
  ]);

  return {
    evaluations: evaluations.map((e) => ({ id: e._id.toString(), ...e, _id: undefined })),
    shortlists: shortlists.map((s) => ({ id: s._id.toString(), ...s, _id: undefined })),
    participants: participants.map((p) => ({ id: p._id.toString(), ...p, _id: undefined })),
  };
}

export async function saveAwardShortlist(
  idToken: string,
  data: {
    category: string;
    nominees: Array<{ participantId: string; fullName: string; rank: number; note?: string }>;
    status: 'DRAFT' | 'SHORTLISTED' | 'APPROVED' | 'PUBLISHED';
  }
) {
  if (!['DRAFT','SHORTLISTED','APPROVED','PUBLISHED'].includes(data.status)) throw new Error('Unknown award status.');
  const isPublishing = data.status === 'APPROVED' || data.status === 'PUBLISHED';
  const actor = await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  const category = assertSafeString(data.category, 'Award category', 120);
  const now = new Date().toISOString();

  const lists = db.collection('awardShortlists');
  if (isPublishing) {
    const previous = data.status === 'APPROVED' ? 'SHORTLISTED' : 'APPROVED';
    const result = await lists.updateOne({category, status: previous}, {$set:{
      status:data.status, updatedBy:actor.email, updatedAt:now,
      ...(data.status === 'APPROVED' ? {approvedBy:actor.email,approvedAt:now} : {publishedBy:actor.email,publishedAt:now})
    }});
    if (!result.matchedCount) throw new Error('Review the saved shortlist and approve it before publication.');
  } else {
    const nominees = await Promise.all(data.nominees.slice(0,20).map(async (n,i)=>{
      const participantId=assertSafeString(n.participantId,'Participant ID',20);
      const mp=await db.collection('participants').findOne({participantId},{projection:{fullName:1,photoId:1}});
      if (!mp) throw Error('Select an MP from the roster.');
      return {participantId,fullName:mp['fullName'],rank:Number(n.rank)||i+1,photoId:mp['photoId']??null,note:sanitizePlainText(n.note||'',200)};
    }));
    if (!nominees.length) throw Error('Select an award recipient.');
    await lists.updateOne({category,status:{$nin:['APPROVED','PUBLISHED']}}, {$set:{
      category, status:data.status, updatedBy:actor.email, updatedAt:now,
      nominees
    }}, {upsert:true});
  }

  await appendAuditLog(db, {
    collection: 'awardShortlists',
    documentId: category,
    action: `Updated award shortlist "${category}" (${data.status})`,
    adminEmail: actor.email,
  });

  const { invalidatePublicDataCache } = await import('./public');
  invalidatePublicDataCache();
  return { success: true };
}
