import { createServerFn } from '@tanstack/react-start';
import type {
  AdminPermission,
  AmendmentStatus,
  BusinessType,
  HouseAccessMode,
  HouseType,
  MajorityType,
  MotionType,
  PresidingRole,
  SansadPublicVisibility,
  SessionStatus,
  SpeakingRequestCategory,
  VoteChoice,
} from '@/types/sansad';

// ── Public Sansad Live ──

export const getSansadLivePublic = createServerFn({ method: 'GET' }).handler(async () => {
  const { getPublicSansadLiveState } = await import('@/services/sansad-parliament');
  return getPublicSansadLiveState();
});

export const getSansadPreview = createServerFn({ method: 'GET' }).handler(async () => {
  const { getMongoDb } = await import('@/services/mongo-client');
  const { getSansadSettings } = await import('@/services/sansad-db');
  const { activeHouseFromMode } = await import('@/services/sansad-parliament');
  const db = await getMongoDb();
  const settings = await getSansadSettings(db);
  const published = ['LIVE', 'CONCLUDED', 'ARCHIVED'].includes(settings.publicVisibility);
  const session = published ? await db.collection('parliamentarySessions').findOne(
    { house: activeHouseFromMode(settings.houseAccessMode) }, { projection: { sessionTitle: 1 } }
  ) : null;
  return {publicVisibility: settings.publicVisibility, title: String(session?.['sessionTitle'] || '')};
});

// ── Participant Auth & Presence ──

export const participantRecordLogin = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; userAgent?: string }) => data)
  .handler(async ({ data }) => {
    const { recordParticipantLogin } = await import('@/services/sansad-auth');
    return recordParticipantLogin(data.idToken, data.userAgent);
  });

export const participantRecordLogout = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { recordParticipantLogout } = await import('@/services/sansad-auth');
    return recordParticipantLogout(data.idToken);
  });

export const participantRecordFailedLogin = createServerFn({ method: 'POST' })
  .validator((data: { participantId: string }) => data)
  .handler(async ({ data }) => {
    const { recordFailedParticipantLogin } = await import('@/services/sansad-auth');
    return recordFailedParticipantLogin(data.participantId);
  });

export const participantHeartbeat = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { heartbeatParticipantPresence } = await import('@/services/sansad-auth');
    return heartbeatParticipantPresence(data.idToken);
  });

export const getParticipantDashboard = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { getParticipantDashboardState } = await import('@/services/sansad-dashboards');
    return getParticipantDashboardState(data.idToken);
  });

export const participantCastVote = createServerFn({ method: 'POST' })
  .validator(
    (data: { idToken: string; motionId: string; choice: VoteChoice; idempotencyKey?: string }) => data
  )
  .handler(async ({ data }) => {
    const { submitElectronicVote } = await import('@/services/sansad-divisions');
    return submitElectronicVote(data.idToken, {
      motionId: data.motionId,
      choice: data.choice,
      ...(data.idempotencyKey !== undefined ? { idempotencyKey: data.idempotencyKey } : {}),
    });
  });

export const participantRequestToSpeak = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      category: SpeakingRequestCategory;
      topic: string;
      ruleReference?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { submitParticipantSpeakingRequest } = await import('@/services/sansad-parliament');
    return submitParticipantSpeakingRequest(data.idToken, data);
  });

export const participantSubmitAmendment = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      billReference: string;
      clauseNumber: string;
      proposedText: string;
      justification: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { submitParticipantAmendment } = await import('@/services/sansad-parliament');
    return submitParticipantAmendment(data.idToken, data);
  });

// ── Presiding Officer Console ──

export const getPresidingConsole = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; house?: HouseType }) => data)
  .handler(async ({ data }) => {
    const { getPresidingConsoleState } = await import('@/services/sansad-dashboards');
    return getPresidingConsoleState(data.idToken, data.house);
  });

export const chairUpdateSession = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      house: HouseType;
      status?: SessionStatus;
      businessType?: BusinessType;
      currentTopic?: string;
      sessionTitle?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { updateParliamentarySession } = await import('@/services/sansad-parliament');
    return updateParliamentarySession(data.idToken, data.house, data);
  });

export const chairSetSpeaker = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      house: HouseType;
      participantId: string;
      topic: string;
      durationSec: number;
    }) => data
  )
  .handler(async ({ data }) => {
    const { setRecognisedSpeaker } = await import('@/services/sansad-parliament');
    return setRecognisedSpeaker(data.idToken, data);
  });

export const chairControlTimer = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      house: HouseType;
      action: 'PAUSE' | 'RESUME' | 'EXTEND' | 'END';
      extendSec?: number;
    }) => data
  )
  .handler(async ({ data }) => {
    const { controlSpeakerTimer } = await import('@/services/sansad-parliament');
    return controlSpeakerTimer(data.idToken, data.house, data.action, data.extendSec);
  });

export const chairReviewSpeakingRequest = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      requestId: string;
      house: HouseType;
      decision: 'APPROVED' | 'REJECTED' | 'DEFERRED' | 'COMPLETED';
      chairNote?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { reviewSpeakingRequest } = await import('@/services/sansad-parliament');
    return reviewSpeakingRequest(
      data.idToken,
      data.requestId,
      data.house,
      data.decision,
      data.chairNote
    );
  });

export const chairResolvePointOfOrder = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      pooId: string;
      house: HouseType;
      status: 'RECOGNISED' | 'UPHELD' | 'OVERRULED' | 'DISMISSED';
      ruling: string;
      publicSummary?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { resolvePointOfOrder } = await import('@/services/sansad-parliament');
    return resolvePointOfOrder(
      data.idToken,
      data.pooId,
      data.house,
      data.status,
      data.ruling,
      data.publicSummary
    );
  });

export const chairRecordConduct = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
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
    }) => data
  )
  .handler(async ({ data }) => {
    const { recordConductDecision } = await import('@/services/sansad-parliament');
    return recordConductDecision(data.idToken, data);
  });

// ── Admin & Super Admin Command Centre ──

export const adminGetSansadCommandCentre = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { getAdminCommandCentreState } = await import('@/services/sansad-dashboards');
    return getAdminCommandCentreState(data.idToken);
  });

export const adminSyncMpRoster = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { syncRosterAdminAction } = await import('@/services/sansad-dashboards');
    return syncRosterAdminAction(data.idToken);
  });

export const superAdminSetVisibility = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; visibility: SansadPublicVisibility }) => data)
  .handler(async ({ data }) => {
    const { setSansadPublicVisibility } = await import('@/services/sansad-parliament');
    return setSansadPublicVisibility(data.idToken, data.visibility);
  });

export const superAdminSetPortalEnabled = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; enabled: boolean }) => data)
  .handler(async ({ data }) => {
    const { setParticipantPortalStatus } = await import('@/services/sansad-parliament');
    return setParticipantPortalStatus(data.idToken, data.enabled);
  });

export const superAdminSetHouseAccess = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      houseAccessMode: HouseAccessMode;
      jointSittingAuthorized: boolean;
    }) => data
  )
  .handler(async ({ data }) => {
    const { setHouseAccessConfiguration } = await import('@/services/sansad-parliament');
    return setHouseAccessConfiguration(data.idToken, data);
  });

export const superAdminSetEmergencyVoting = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; suspended: boolean; reason: string }) => data)
  .handler(async ({ data }) => {
    const { setEmergencyVotingSuspension } = await import('@/services/sansad-parliament');
    return setEmergencyVotingSuspension(data.idToken, data.suspended, data.reason);
  });

export const superAdminUpdateAdminPermissions = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      targetEmail: string;
      permissions: AdminPermission[];
      presidingRole: PresidingRole;
      presidingTitle?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { updateAdminPermissionsAndPresidingRole } = await import('@/services/sansad-parliament');
    return updateAdminPermissionsAndPresidingRole(
      data.idToken,
      data.targetEmail,
      data.permissions,
      data.presidingRole,
      data.presidingTitle
    );
  });

export const adminGenerateParticipantCred = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; participantId: string }) => data)
  .handler(async ({ data }) => {
    const { generateSingleParticipantCredential } = await import('@/services/sansad-auth');
    return generateSingleParticipantCredential(data.idToken, data.participantId);
  });

export const adminBulkGenerateCreds = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      scope: 'LOK_SABHA' | 'RAJYA_SABHA' | 'ALL' | 'MISSING' | 'SELECTED';
      selectedIds?: string[];
    }) => data
  )
  .handler(async ({ data }) => {
    const { bulkGenerateParticipantCredentials } = await import('@/services/sansad-auth');
    return bulkGenerateParticipantCredentials(data.idToken, data.scope, data.selectedIds);
  });

export const adminResetParticipantPwd = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; participantId: string }) => data)
  .handler(async ({ data }) => {
    const { resetParticipantCredentialPassword } = await import('@/services/sansad-auth');
    return resetParticipantCredentialPassword(data.idToken, data.participantId);
  });

export const adminSetParticipantStatus = createServerFn({ method: 'POST' })
  .validator(
    (data: { idToken: string; participantId: string; status: 'ACTIVE' | 'SUSPENDED'; reason?: string }) =>
      data
  )
  .handler(async ({ data }) => {
    const { updateParticipantAccountStatus } = await import('@/services/sansad-auth');
    return updateParticipantAccountStatus(data.idToken, data.participantId, data.status, data.reason);
  });

export const adminSearchMps = createServerFn({ method: 'POST' })
  .validator(
    (data: { idToken: string; query: string; houseFilter?: string; blocFilter?: string; limit?: number }) =>
      data
  )
  .handler(async ({ data }) => {
    const { searchParticipantsDirectory } = await import('@/services/sansad-parliament');
    return searchParticipantsDirectory(data.idToken, data.query, data);
  });

export const adminGetAttendanceMonitor = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { getAttendanceMonitor } = await import('@/services/sansad-parliament');
    return getAttendanceMonitor(data.idToken);
  });

export const adminSetAttendance = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; participantId: string; status: 'PRESENT' | 'ABSENT' }) => data)
  .handler(async ({ data }) => {
    const { setParticipantPhysicalAttendance } = await import('@/services/sansad-parliament');
    return setParticipantPhysicalAttendance(data.idToken, data.participantId, data.status);
  });

export const adminPostAnnouncement = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      title: string;
      body: string;
      targetType: 'PUBLIC' | 'ALL_PARTICIPANTS' | 'LOK_SABHA' | 'RAJYA_SABHA' | 'BLOC' | 'PARTICIPANT';
      targetValue?: string;
      priority?: 'NORMAL' | 'URGENT' | 'EMERGENCY';
    }) => data
  )
  .handler(async ({ data }) => {
    const { postParliamentaryAnnouncement } = await import('@/services/sansad-parliament');
    return postParliamentaryAnnouncement(data.idToken, data);
  });

export const adminPostActivity = createServerFn({ method: 'POST' })
  .validator(
    (data: { idToken: string; house: HouseType; type: string; title: string; summary: string }) => data
  )
  .handler(async ({ data }) => {
    const { postParliamentaryActivity } = await import('@/services/sansad-parliament');
    return postParliamentaryActivity(data.idToken, data);
  });

export const adminReviewAmendment = createServerFn({ method: 'POST' })
  .validator(
    (data: { idToken: string; amendmentId: string; status: AmendmentStatus; note?: string }) => data
  )
  .handler(async ({ data }) => {
    const { reviewLegislativeAmendment } = await import('@/services/sansad-parliament');
    return reviewLegislativeAmendment(data.idToken, data.amendmentId, data.status, data.note);
  });

// ── Electronic Divisions ──

export const adminCreateMotion = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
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
    }) => data
  )
  .handler(async ({ data }) => {
    const { createVotingMotion } = await import('@/services/sansad-divisions');
    return createVotingMotion(data.idToken, data);
  });

export const chairTransitionMotion = createServerFn({ method: 'POST' })
  .validator(
    (data: { idToken: string; motionId: string; targetStatus: 'READY_FOR_APPROVAL' | 'APPROVED' }) =>
      data
  )
  .handler(async ({ data }) => {
    const { transitionMotionToReadyOrApproved } = await import('@/services/sansad-divisions');
    return transitionMotionToReadyOrApproved(data.idToken, data.motionId, data.targetStatus);
  });

export const chairOpenDivision = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; motionId: string }) => data)
  .handler(async ({ data }) => {
    const { openElectronicDivision } = await import('@/services/sansad-divisions');
    return openElectronicDivision(data.idToken, data.motionId);
  });

export const chairCloseDivision = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; motionId: string }) => data)
  .handler(async ({ data }) => {
    const { closeElectronicDivision } = await import('@/services/sansad-divisions');
    return closeElectronicDivision(data.idToken, data.motionId);
  });

export const chairVerifyOrDeclareDivision = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      motionId: string;
      action: 'VERIFY' | 'DECLARE' | 'ARCHIVE';
      castingVoteChoice?: 'AYE' | 'NO';
      castingVoteReason?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { verifyAndDeclareDivision } = await import('@/services/sansad-divisions');
    return verifyAndDeclareDivision(
      data.idToken,
      data.motionId,
      data.action,
      data.castingVoteChoice,
      data.castingVoteReason
    );
  });

export const chairCancelDivision = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; motionId: string; reason: string }) => data)
  .handler(async ({ data }) => {
    const { cancelElectronicDivision } = await import('@/services/sansad-divisions');
    return cancelElectronicDivision(data.idToken, data.motionId, data.reason);
  });

// ── Evaluations & Shortlisting ──

export const adminGetEvaluations = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { getEvaluationsAndShortlists } = await import('@/services/sansad-divisions');
    return getEvaluationsAndShortlists(data.idToken);
  });

export const adminUpsertEvaluation = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      participantId: string;
      oratory: number;
      research: number;
      diplomacy: number;
      parliamentaryConduct: number;
      remarks?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { upsertEvaluationScore } = await import('@/services/sansad-divisions');
    return upsertEvaluationScore(data.idToken, data);
  });

export const adminSaveShortlist = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      idToken: string;
      category: string;
      nominees: Array<{ participantId: string; fullName: string; rank: number; note?: string }>;
      status: 'DRAFT' | 'SHORTLISTED' | 'APPROVED' | 'PUBLISHED';
    }) => data
  )
  .handler(async ({ data }) => {
    const { saveAwardShortlist } = await import('@/services/sansad-divisions');
    return saveAwardShortlist(data.idToken, data);
  });

export const adminGetHouseProfiles = createServerFn({method:'POST'})
  .validator((data:{idToken:string}) => data)
  .handler(async ({data}) => (await import('@/services/sansad-parliament')).getHouseProfiles(data.idToken));

export const adminSaveHouseProfile = createServerFn({method:'POST'})
  .validator((data:{idToken:string; id:string; name?:string; photoId?:string|null}) => data)
  .handler(async ({data}) => (await import('@/services/sansad-parliament')).saveHouseProfile(data.idToken,data));

export const getParliamentArchive = createServerFn({method:'POST'})
  .validator((input:{idToken:string;kind:string; house:string; day:string; search:string; page:number; latestStages?:boolean; session?:string})=>input)
  .handler(async ({data})=>(await import('@/services/sansad-parliament')).readParliamentArchive(data,data.idToken));

export const getDeclaredRoll = createServerFn({method:'GET'})
 .validator((input:{house:string;search:string;day:string;page:number})=>input)
 .handler(async({data})=>(await import('@/services/sansad-parliament')).readDeclaredRoll(data));

export const checkParliamentStaff = createServerFn({method:'POST'})
 .validator((input:{idToken:string})=>input)
 .handler(async({data})=>{await (await import('@/services/sansad-auth')).getAdminContextByToken(data.idToken);return true;});
export const judgeRoster = createServerFn({method:'POST'}).validator((d:{idToken:string})=>d).handler(async({data})=>(await import('@/services/judges')).judgingRoster(data.idToken));
export const getJudges = createServerFn({method:'POST'}).validator((d:{idToken:string})=>d).handler(async({data})=>(await import('@/services/judges')).listJudges(data.idToken));
export const setJudge = createServerFn({method:'POST'}).validator((d:{idToken:string;email:string;enabled:boolean})=>d).handler(async({data})=>(await import('@/services/judges')).appointJudge(data.idToken,data.email,data.enabled));
export const setWinnerPortrait = createServerFn({method:'POST'}).validator((d:{idToken:string;category:string;participantId:string;photoId:string})=>d).handler(async({data})=>(await import('@/services/judges')).updateWinnerPortrait(data.idToken,data.category,data.participantId,data.photoId));
