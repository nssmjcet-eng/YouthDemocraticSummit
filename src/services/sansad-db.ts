import type { Db } from 'mongodb';
import {
  normalizeBloc,
  participantIdToInternalEmail,
  type HouseAccessMode,
  type SansadPublicVisibility,
} from '@/types/sansad';

export interface SansadSettingsDoc {
  key: 'global';
  publicVisibility: SansadPublicVisibility;
  participantPortalEnabled: boolean;
  houseAccessMode: HouseAccessMode;
  jointSittingAuthorized: boolean;
  jointSittingPresidingOfficer: {
    email: string;
    name: string;
    title: string;
  } | null;
  emergencyVotingSuspended: boolean;
  stateVersion: number;
  updatedAt: string;
  updatedBy: string;
}

let sansadIndexesEnsured = false;

export async function ensureSansadIndexes(db: Db): Promise<void> {
  if (sansadIndexesEnsured) return;
  sansadIndexesEnsured = true;

  try {
    await Promise.all([
      db.collection('sansadSettings').createIndex({ key: 1 }, { unique: true }),
      db.collection('participants').createIndex({ participantId: 1 }, { unique: true }),
      db.collection('participants').createIndex({ internalEmail: 1 }, { unique: true }),
      db.collection('participants').createIndex({ firebaseUid: 1 }, { unique: true, sparse: true }),
      db.collection('participants').createIndex({ house: 1, seatNumber: 1 }),
      db.collection('participants').createIndex({ partyId: 1 }),
      db.collection('participants').createIndex({ bloc: 1 }),
      db.collection('participants').createIndex({ applicationId: 1 }),
      db.collection('participants').createIndex(
        {
          fullName: 'text',
          participantId: 'text',
          partyName: 'text',
          bloc: 'text',
          portfolio: 'text',
          constituency: 'text',
          state: 'text',
        },
        { name: 'participants_search_text' }
      ),
      db.collection('parliamentarySessions').createIndex({ house: 1 }, { unique: true }),
      db.collection('parliamentaryActivities').createIndex({ house: 1, createdAt: -1 }),
      db.collection('speakingRequests').createIndex({ house: 1, status: 1, createdAt: 1 }),
      db.collection('speakingRequests').createIndex({ participantId: 1, status: 1 }),
      db.collection('pointsOfOrder').createIndex({ house: 1, status: 1, createdAt: -1 }),
      db.collection('amendments').createIndex({ amendmentCode: 1 }, { unique: true }),
      db.collection('amendments').createIndex({ house: 1, status: 1, createdAt: -1 }),
      db.collection('votingMotions').createIndex({ motionCode: 1 }, { unique: true }),
      db.collection('votingMotions').createIndex({ house: 1, status: 1, createdAt: -1 }),
      db.collection('eligibleVoterSnapshots').createIndex(
        { motionId: 1, participantId: 1 },
        { unique: true }
      ),
      // CRITICAL: Database-level duplicate vote prevention
      db.collection('acceptedVotes').createIndex(
        { motionId: 1, participantId: 1 },
        { unique: true, name: 'unique_vote_per_division_participant' }
      ),
      db.collection('acceptedVotes').createIndex({ motionId: 1, recordedAt: 1 }),
      db.collection('acceptedVotes').createIndex({ participantId: 1, recordedAt: -1 }),
      db.collection('pointsOfOrder').createIndex({ participantId: 1, createdAt: -1 }),
      db.collection('parliamentaryActivities').createIndex({ isPublic: 1, createdAt: -1 }),
      db.collection('conductRecords').createIndex({ participantId: 1, createdAt: -1 }),
      db.collection('parliamentaryAnnouncements').createIndex({ isActive: 1, createdAt: -1 }),
      db.collection('evaluations').createIndex({ participantId: 1, judgeEmail: 1 }, { unique: true }),
      db.collection('awardShortlists').createIndex({ category: 1 }, { unique: true }),
      db.collection('loginHistory').createIndex({ participantId: 1, timestamp: -1 }),
      db.collection('securityLogs').createIndex({ timestamp: -1 }),
      db.collection('rateLimits').createIndex({ key: 1 }, { unique: true }),
      db.collection('rateLimits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
  } catch (err) {
    console.warn('[SansadDB] Index creation warning:', err);
  }
}

export async function getSansadSettings(db: Db): Promise<SansadSettingsDoc> {
  await ensureSansadIndexes(db);
  const existing = await db.collection('sansadSettings').findOne({ key: 'global' }, { projection: { _id: 0 } });
  if (existing) {
    return existing as unknown as SansadSettingsDoc;
  }

  const defaults: SansadSettingsDoc = {
    key: 'global',
    publicVisibility: 'COMING_SOON',
    participantPortalEnabled: false,
    houseAccessMode: 'LOCKED',
    jointSittingAuthorized: false,
    jointSittingPresidingOfficer: null,
    emergencyVotingSuspended: false,
    stateVersion: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  };

  await db.collection('sansadSettings').updateOne(
    { key: 'global' },
    { $setOnInsert: defaults },
    { upsert: true }
  );

  const created = await db.collection('sansadSettings').findOne({ key: 'global' }, { projection: { _id: 0 } });
  return (created as unknown as SansadSettingsDoc) || defaults;
}

export async function bumpStateVersion(db: Db, updatedBy = 'system'): Promise<number> {
  const res = await db.collection('sansadSettings').findOneAndUpdate(
    { key: 'global' },
    {
      $inc: { stateVersion: 1 },
      $set: { updatedAt: new Date().toISOString(), updatedBy },
    },
    { upsert: true, returnDocument: 'after' }
  );
  return (res as any)?.stateVersion ?? Date.now();
}

export async function appendAuditLog(
  db: Db,
  entry: {
    collection: string;
    documentId: string;
    action: string;
    adminEmail: string;
    details?: string;
    previousState?: unknown;
    newState?: unknown;
    outcome?: 'SUCCESS' | 'FAILURE' | 'DENIED';
    reason?: string;
  }
): Promise<void> {
  // Never log secrets or passwords in audit logs
  await db.collection('auditLogs').insertOne({
    collection: entry.collection,
    documentId: entry.documentId,
    action: entry.action,
    adminEmail: entry.adminEmail,
    details: entry.details || '',
    previousState: entry.previousState ?? null,
    newState: entry.newState ?? null,
    outcome: entry.outcome || 'SUCCESS',
    reason: entry.reason || null,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Idempotently syncs the 125-MP roster from ACCEPTED team applications + parties.
 * First 3 members of each team (leader + 2) -> Lok Sabha (YDS-LS-001..075).
 * Remaining 2 members of each team -> Rajya Sabha (YDS-RS-001..050).
 * Never overwrites existing firebaseUid, credentialStatus, login stats, or attendance.
 */
export async function syncParticipantsFromAcceptedTeams(db: Db): Promise<{
  syncedCount: number;
  lokSabhaCount: number;
  rajyaSabhaCount: number;
}> {
  await ensureSansadIndexes(db);
  const [apps, parties] = await Promise.all([
    db.collection('applications').find({ status: 'ACCEPTED' }).sort({ applicationId: 1 }).toArray(),
    db.collection('parties').find({}).toArray(),
  ]);

  const partyById = new Map<string, any>();
  for (const p of parties) {
    partyById.set(p._id.toString(), p);
  }

  if (apps.length > 25) throw new Error('There are more finalist teams than available seats.');
  const roster = db.collection('participants');
  const seats = await roster.find({}, {projection:{participantId:1,applicationId:1,fullName:1,house:1,seatNumber:1}}).toArray();
  const occupied = new Set(seats.map(row=>String(row['participantId'])));
  const memberKey = (app:string, name:string, house:string) => JSON.stringify([app,name.trim().toLowerCase(),house]);
  const existing = new Map(seats.map(row=>[memberKey(String(row['applicationId']),String(row['fullName']),String(row['house'])),row]));
  const confirmedIds = new Set<string>();
  let lokSabhaCount = 0;
  let rajyaSabhaCount = 0;
  const now = new Date().toISOString();

  for (const app of apps) {
    const party = app['assignedPartyId'] ? partyById.get(String(app['assignedPartyId'])) : null;
    const partyName = party?.name || (app['assignedPartyName'] as string) || 'Unassigned Party';
    const partyAbbreviation = party?.abbreviation || null;
    const partyLogoId = party?.logoId || null;
    const bloc = normalizeBloc(party?.classification);
    const appId = (app['applicationId'] as string) || app._id.toString();
    const teamName = (app['temporaryTeamName'] as string) || 'Team';

    const teamPeople: Array<{ fullName: string; roleInTeam: 'LEADER' | 'MEMBER' }> = [];
    if (app['teamLeader']?.fullName) {
      teamPeople.push({ fullName: String(app['teamLeader'].fullName).trim(), roleInTeam: 'LEADER' });
    }
    const members = Array.isArray(app['members']) ? app['members'] : [];
    for (const m of members) {
      if (m?.fullName) {
        teamPeople.push({ fullName: String(m.fullName).trim(), roleInTeam: 'MEMBER' });
      }
    }

    for (let i = 0; i < teamPeople.length; i++) {
      const person = teamPeople[i]!;
      const isLS = i < 3;
      const house = isLS ? 'LOK_SABHA' : 'RAJYA_SABHA';
      const prior = existing.get(memberKey(appId,person.fullName,house));
      const prefix = isLS ? 'YDS-LS-' : 'YDS-RS-';
      let seatNumber = prior ? Number(prior['seatNumber']) : 1;
      const formatId = (seat:number) => prefix+String(seat).padStart(3,'0');
      if (!prior) while (occupied.has(formatId(seatNumber))) seatNumber++;
      if (seatNumber > (isLS ? 75 : 50)) throw new Error('No free seats in this House. Review existing assignments before syncing.');
      const participantId = prior ? String(prior['participantId']) : formatId(seatNumber);
      occupied.add(participantId);
      confirmedIds.add(participantId);
      if (isLS) lokSabhaCount++; else rajyaSabhaCount++;
      const internalEmail = participantIdToInternalEmail(participantId);

      await db.collection('participants').updateOne(
        { participantId, applicationId:appId, fullName:prior?.['fullName'] ?? person.fullName },
        {
          $set: {
            fullName: person.fullName,
            house,
            seatNumber,
            partyId: app['assignedPartyId'] ? String(app['assignedPartyId']) : null,
            partyName,
            partyAbbreviation,
            partyLogoId,
            bloc,
            applicationId: appId,
            teamName,
            roleInTeam: person.roleInTeam,
            updatedAt: now,
          },
          $setOnInsert: {
            participantId,
            internalEmail,
            // Leave the sparse unique UID field absent until credentials are issued.
            credentialStatus: 'PENDING',
            accountStatus: 'ACTIVE',
            photoId: null,
            portfolio: person.roleInTeam === 'LEADER' ? 'Party Leader / MP' : 'Member of Parliament',
            constituency: isLS ? `Constituency ${seatNumber}` : 'State Nominee',
            state: 'Telangana',
            physicalAttendance: 'ABSENT',
            attendanceUpdatedAt: null,
            attendanceUpdatedBy: null,
            firstLoginAt: null,
            lastLoginAt: null,
            loginCount: 0,
            lastLogoutAt: null,
            lastActiveAt: null,
            createdAt: now,
          },
        },
        { upsert: true }
      );
    }
  }

  const withdrawn = seats.filter(row => row['applicationId'] && !confirmedIds.has(String(row['participantId']))).map(row=>row._id);
  if (withdrawn.length) await roster.updateMany({_id:{$in:withdrawn}}, {$set:{accountStatus:'SUSPENDED',updatedAt:now}});
  return {
    syncedCount: lokSabhaCount + rajyaSabhaCount,
    lokSabhaCount,
    rajyaSabhaCount,
  };
}
