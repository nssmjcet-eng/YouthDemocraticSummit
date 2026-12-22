import { getMongoDb } from './mongo-client';
import {
  getAdminContextByToken,
  recordParticipantActivity,
  requireAdminPermission,
  requireParticipantByToken,
  requirePresidingOfficer,
  requireSuperAdminContext,
} from './sansad-auth';
import { isFirebaseAdminConfigured } from './firebase-admin';
import { getSansadSettings, syncParticipantsFromAcceptedTeams } from './sansad-db';
import { getOrCreateSession } from './sansad-parliament';
import { QUORUM_FRAMEWORK, type HouseType } from '@/types/sansad';
import { ownerIdentity } from './owner.server';

export async function getParticipantDashboardState(idToken: string) {
  const db = await getMongoDb();
  const ctx = await requireParticipantByToken(idToken, { dbOverride: db });
  const mp = ctx.participant;
  const activeHouse: HouseType =
    ctx.settings.houseAccessMode === 'JOINT_SITTING' ? 'JOINT_SITTING' : mp.house;

  const [session, announcements, openMotion, declaredMotions, myVotes, myRequests, myPoos, amendments] =
    await Promise.all([
      getOrCreateSession(db, activeHouse),
      db
        .collection('parliamentaryAnnouncements')
        .find({
          isActive: true,
          $or: [
            { targetType: 'PUBLIC' },
            { targetType: 'ALL_PARTICIPANTS' },
            { targetType: mp.house },
            { targetType: 'BLOC', targetValue: mp.bloc },
            { targetType: 'PARTICIPANT', targetValue: mp.participantId },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(15)
        .toArray(),
      db
        .collection('votingMotions')
        .findOne({ house: activeHouse, status: 'VOTING_OPEN' }),
      db
        .collection('votingMotions')
        .find({ house: { $in: [mp.house, 'JOINT_SITTING'] }, status: { $in: ['OFFICIALLY_DECLARED', 'ARCHIVED'] } })
        .sort({ declaredAt: -1 })
        .limit(10)
        .toArray(),
      db
        .collection('acceptedVotes')
        .find({ participantId: mp.participantId })
        .sort({ recordedAt: -1 })
        .limit(20)
        .toArray(),
      db
        .collection('speakingRequests')
        .find({ participantId: mp.participantId })
        .sort({ createdAt: -1 })
        .limit(10)
        .toArray(),
      db
        .collection('pointsOfOrder')
        .find({ participantId: mp.participantId })
        .sort({ createdAt: -1 })
        .limit(10)
        .toArray(),
      db
        .collection('amendments')
        .find({ house: mp.house })
        .sort({ createdAt: -1 })
        .limit(20)
        .toArray(),
      // Reuse the authenticated dashboard refresh for presence. A transient
      // presence write failure must not hide the voting controls.
      recordParticipantActivity(db, mp.participantId).catch(() => undefined),
    ]);

  let openDivision: any = null;
  if (openMotion) {
    const motionId = openMotion._id.toString();
    const myVoteForOpen = myVotes.find((v) => v['motionId'] === motionId) || null;
    const participationCount = await db.collection('acceptedVotes').countDocuments({ motionId });
    openDivision = {
      id: motionId,
      motionCode: openMotion['motionCode'],
      title: openMotion['title'],
      question: openMotion['question'],
      description: openMotion['description'],
      billReference: openMotion['billReference'],
      amendmentReference: openMotion['amendmentReference'],
      clauseNumber: openMotion['clauseNumber'],
      house: openMotion['house'],
      motionType: openMotion['motionType'],
      instructions: openMotion['instructions'],
      closesAtMs: openMotion['closesAtMs'],
      eligibleCount: openMotion['eligibleCount'],
      participationCount, // Only participation progress, NEVER Aye/No breakdown while open
      myVote: myVoteForOpen
        ? {
            choice: myVoteForOpen['choice'],
            receiptId: myVoteForOpen['receiptId'],
            recordedAt: myVoteForOpen['recordedAt'],
          }
        : null,
    };
  }

  return {
    serverTime: Date.now(),
    stateVersion: ctx.settings.stateVersion,
    houseAccessMode: ctx.settings.houseAccessMode,
    canVote: ctx.canVoteInActiveMode,
    emergencyVotingSuspended: ctx.settings.emergencyVotingSuspended,
    participant: {
      participantId: mp.participantId,
      fullName: mp.fullName,
      photoId: mp.photoId,
      house: mp.house,
      seatNumber: mp.seatNumber,
      partyName: mp.partyName,
      partyAbbreviation: mp.partyAbbreviation,
      partyLogoId: mp.partyLogoId,
      bloc: mp.bloc,
      portfolio: mp.portfolio,
      constituency: mp.constituency,
      state: mp.state,
      physicalAttendance: mp.physicalAttendance,
    },
    session: {
      house: session['house'],
      status: session['status'],
      businessType: session['businessType'],
      sessionTitle: session['sessionTitle'],
      currentTopic: session['currentTopic'],
      presidingOfficerName: session['presidingOfficerName'],
      presidingOfficerTitle: session['presidingOfficerTitle'],
      currentSpeaker: session['currentSpeaker'],
    },
    openDivision,
    announcements: announcements.map((a) => ({
      id: a._id.toString(),
      title: a['title'],
      body: a['body'],
      priority: a['priority'],
      targetType: a['targetType'],
      createdAt: a['createdAt'],
    })),
    declaredResults: declaredMotions.map((m) => ({
      id: m._id.toString(),
      motionCode: m['motionCode'],
      title: m['title'],
      question: m['question'],
      house: m['house'],
      tally: m['tally'],
      declaredAt: m['declaredAt'],
    })),
    myVotingHistory: myVotes.map((v) => ({
      motionId: v['motionId'],
      motionCode: v['motionCode'],
      choice: v['choice'],
      receiptId: v['receiptId'],
      recordedAt: v['recordedAt'],
    })),
    mySpeakingRequests: myRequests.map((r) => ({
      id: r._id.toString(),
      category: r['category'],
      topic: r['topic'],
      status: r['status'],
      chairNote: r['chairNote'],
      createdAt: r['createdAt'],
    })),
    myPointsOfOrder: myPoos.map((p) => ({
      id: p._id.toString(),
      ruleReference: p['ruleReference'],
      reason: p['reason'],
      status: p['status'],
      ruling: p['ruling'],
      createdAt: p['createdAt'],
    })),
    amendments: amendments.map((a) => ({
      id: a._id.toString(),
      amendmentCode: a['amendmentCode'],
      participantId: a['participantId'],
      participantName: a['participantName'],
      billReference: a['billReference'],
      clauseNumber: a['clauseNumber'],
      proposedText: a['proposedText'],
      status: a['status'],
      createdAt: a['createdAt'],
    })),
  };
}

export async function getPresidingConsoleState(idToken: string, requestedHouse?: HouseType) {
  const db = await getMongoDb();
  const actor = await requirePresidingOfficer(idToken, requestedHouse, db);
  const settings = await getSansadSettings(db);

  let house: HouseType = requestedHouse || 'LOK_SABHA';
  if (!requestedHouse) {
    if (actor.presidingRole === 'CHAIRMAN_RAJYA_SABHA') house = 'RAJYA_SABHA';
    else if (actor.presidingRole === 'JOINT_PRESIDING_OFFICER' && settings.jointSittingAuthorized) {
      house = 'JOINT_SITTING';
    } else {
      house = 'LOK_SABHA';
    }
  }
  await requirePresidingOfficer(idToken, house, db);

  const mpFilter = house === 'JOINT_SITTING' ? {} : { house };
  const [session, mps, speakingRequests, pointsOfOrder, amendments, motions, announcements, conductRecords] =
    await Promise.all([
      getOrCreateSession(db, house),
      db.collection('participants').find(mpFilter).sort({ seatNumber: 1 }).toArray(),
      db
        .collection('speakingRequests')
        .find({ house: house === 'JOINT_SITTING' ? { $in: ['LOK_SABHA', 'RAJYA_SABHA'] } : house })
        .sort({ createdAt: 1 })
        .limit(50)
        .toArray(),
      db
        .collection('pointsOfOrder')
        .find({ house: house === 'JOINT_SITTING' ? { $in: ['LOK_SABHA', 'RAJYA_SABHA'] } : house })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray(),
      db
        .collection('amendments')
        .find({ house: house === 'JOINT_SITTING' ? { $in: ['LOK_SABHA', 'RAJYA_SABHA'] } : house })
        .sort({ createdAt: -1 })
        .limit(40)
        .toArray(),
      db.collection('votingMotions').find({ house }).sort({ createdAt: -1 }).limit(25).toArray(),
      db.collection('parliamentaryAnnouncements').find({ isActive: true }).sort({ createdAt: -1 }).limit(10).toArray(),
      db.collection('conductRecords').find({ house }).sort({ createdAt: -1 }).limit(20).toArray(),
    ]);

  const nowMs = Date.now();
  const presentCount = mps.filter((m) => m['physicalAttendance'] === 'PRESENT').length;
  const onlineCount = mps.filter((m) => {
    const t = m['lastActiveAt'] ? Date.parse(String(m['lastActiveAt'])) : 0;
    return t > 0 && nowMs - t <= 60_000;
  }).length;
  const quorumMeta = QUORUM_FRAMEWORK[house];

  // For any open motion, include participation progress (how many voted vs not voted)
  const enrichedMotions = await Promise.all(
    motions.map(async (m) => {
      const mid = m._id.toString();
      let participationCount = m['tally']?.totalVotes ?? 0;
      let nonVoters: Array<{ participantId: string; fullName: string }> = [];
      if (m['status'] === 'VOTING_OPEN') {
        const votes = await db
          .collection('acceptedVotes')
          .find({ motionId: mid }, { projection: { participantId: 1 } })
          .toArray();
        const votedSet = new Set(votes.map((v) => String(v['participantId'])));
        participationCount = votedSet.size;
        nonVoters = mps
          .filter((p) => !votedSet.has(String(p['participantId'])))
          .slice(0, 30)
          .map((p) => ({ participantId: String(p['participantId']), fullName: String(p['fullName']) }));
      }
      return {
        id: mid,
        motionCode: m['motionCode'],
        title: m['title'],
        question: m['question'],
        house: m['house'],
        motionType: m['motionType'],
        majorityType: m['majorityType'],
        durationSec: m['durationSec'],
        status: m['status'],
        closesAtMs: m['closesAtMs'] || null,
        eligibleCount: m['eligibleCount'] || mps.length,
        participationCount,
        nonVoters,
        tally: m['tally'] || null,
        castingVote: m['castingVote'] || null,
        declaredAt: m['declaredAt'] || null,
      };
    })
  );

  return {
    serverTime: Date.now(),
    stateVersion: settings.stateVersion,
    officer: {
      email: actor.email,
      presidingRole: actor.presidingRole,
      presidingTitle: actor.presidingTitle,
      isSuperAdmin: actor.isSuperAdmin,
    },
    house,
    quorum: {
      total: quorumMeta.total,
      required: quorumMeta.required,
      present: presentCount,
      absent: Math.max(0, mps.length - presentCount),
      online: onlineCount,
      satisfied: presentCount >= quorumMeta.required,
      articleRef: quorumMeta.articleRef,
    },
    session: {
      house: session['house'],
      status: session['status'],
      businessType: session['businessType'],
      sessionTitle: session['sessionTitle'],
      currentTopic: session['currentTopic'],
      currentSpeaker: session['currentSpeaker'],
    },
    speakingRequests: speakingRequests.map((r) => ({ id: r._id.toString(), ...r, _id: undefined })),
    pointsOfOrder: pointsOfOrder.map((p) => ({ id: p._id.toString(), ...p, _id: undefined })),
    amendments: amendments.map((a) => ({ id: a._id.toString(), ...a, _id: undefined })),
    motions: enrichedMotions,
    announcements: announcements.map((a) => ({ id: a._id.toString(), ...a, _id: undefined })),
    conductRecords: conductRecords.map((c) => ({ id: c._id.toString(), ...c, _id: undefined })),
  };
}

export async function getAdminCommandCentreState(idToken: string) {
  const ctx = await getAdminContextByToken(idToken);
  const db = await getMongoDb();
  const settings = await getSansadSettings(db);

  const [participantsCount, generatedCount, pendingCount, motions, admins] = await Promise.all([
    db.collection('participants').countDocuments({}),
    db.collection('participants').countDocuments({ credentialStatus: 'GENERATED' }),
    db.collection('participants').countDocuments({ credentialStatus: { $in: ['PENDING', 'FAILED_RECONCILE'] } }),
    db.collection('votingMotions').find({}).sort({ createdAt: -1 }).limit(25).toArray(),
    ctx.isSuperAdmin ? db.collection('adminUsers').find({}).toArray() : Promise.resolve([]),
  ]);

  return {
    actor: {
      email: ctx.email,
      role: ctx.role,
      isSuperAdmin: ctx.isSuperAdmin,
      permissions: ctx.permissions,
      presidingRole: ctx.presidingRole,
    },
    firebaseAdminConfigured: isFirebaseAdminConfigured(),
    settings,
    rosterSummary: {
      total: participantsCount,
      generated: generatedCount,
      pending: pendingCount,
    },
    motions: motions.map((m) => ({
      id: m._id.toString(),
      motionCode: m['motionCode'],
      title: m['title'],
      question: m['question'],
      house: m['house'],
      motionType: m['motionType'],
      majorityType: m['majorityType'],
      durationSec: m['durationSec'],
      closesAtMs: m['closesAtMs'] || null,
      status: m['status'],
      tally: m['tally'] || null,
      declaredAt: m['declaredAt'] || null,
    })),
    adminUsers: admins.map((a) => ({
      id: a._id.toString(),
      email: a['email'],
      role: ownerIdentity.matches(a['email']) ? 'SUPER_ADMIN' : 'ADMIN',
      status: a['status'],
      permissions: a['permissions'] || [],
      presidingRole: a['presidingRole'] || 'NONE',
      presidingTitle: a['presidingTitle'] || '',
    })),
  };
}

export async function syncRosterAdminAction(idToken: string) {
  await requireSuperAdminContext(idToken);
  const db = await getMongoDb();
  return syncParticipantsFromAcceptedTeams(db);
}
