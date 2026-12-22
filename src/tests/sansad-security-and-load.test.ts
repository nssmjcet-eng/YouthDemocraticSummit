import test from 'node:test';
import { ownerIdentity } from '../services/owner.server.ts';
import assert from 'node:assert/strict';
import { setTestTokenVerifier } from '../services/firebase-admin.ts';
import {
  getAdminContextByToken,
  isParticipantAllowedInMode,
  requireAdminPermission,
  requireParticipantByToken,
  requirePresidingOfficer,
  requireSuperAdminContext,
} from '../services/sansad-auth.ts';
import {
  computeDivisionTally,
  openElectronicDivision,
  submitElectronicVote,
  closeElectronicDivision,
} from '../services/sansad-divisions.ts';
import { getPublicSansadLiveState } from '../services/sansad-parliament.ts';
import {
  assertNoMongoOperators,
  clearMemoryRateLimits,
  enforceRateLimit,
  generateSecurePassword,
  sanitizePlainText,
} from '../services/rate-limit.ts';
import type { SansadSettingsDoc } from '../services/sansad-db.ts';

// ── Isolated In-Memory MongoDB Test Harness (supports unique indexes & concurrent simulation) ──

class InMemoryCollection {
  name: string;
  docs: any[] = [];
  uniqueKeys: string[][] = [];

  constructor(name: string, uniqueKeys: string[][] = []) {
    this.name = name;
    this.uniqueKeys = uniqueKeys;
  }

  private matches(doc: any, filter: Record<string, any>): boolean {
    for (const [k, v] of Object.entries(filter)) {
      if (k === '_id' && v && typeof v === 'object' && !('$in' in v)) {
        if (String(doc._id) !== String(v)) return false;
        continue;
      }
      // MongoDB equality with null also matches a missing field on first login.
      if (v === null && doc[k] == null) continue;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        if ('$in' in v) {
          if (!v.$in.includes(doc[k])) return false;
        } else if ('$gt' in v) {
          if (!(doc[k] > v.$gt)) return false;
        } else {
          if (doc[k] !== v) return false;
        }
      } else {
        const docVal = k === '_id' ? String(doc._id) : doc[k];
        const filterVal = k === '_id' ? String(v) : v;
        if (docVal !== filterVal) return false;
      }
    }
    return true;
  }

  private checkUnique(doc: any) {
    for (const keyTuple of this.uniqueKeys) {
      const conflict = this.docs.find((existing) =>
        keyTuple.every((field) => existing[field] !== undefined && existing[field] === doc[field])
      );
      if (conflict) {
        const err: any = new Error(`E11000 duplicate key error on ${this.name}`);
        err.code = 11000;
        throw err;
      }
    }
  }

  async createIndex() {
    return 'ok';
  }

  async findOne(filter: Record<string, any>) {
    const found = this.docs.find((d) => this.matches(d, filter));
    return found ? structuredClone(found) : null;
  }

  find(filter: Record<string, any> = {}) {
    const matched = this.docs.filter((d) => this.matches(d, filter)).map((d) => structuredClone(d));
    return {
      sort: () => ({
        limit: (n: number) => ({ toArray: async () => matched.slice(0, n) }),
        toArray: async () => matched,
      }),
      limit: (n: number) => ({ toArray: async () => matched.slice(0, n) }),
      toArray: async () => matched,
    };
  }

  async countDocuments(filter: Record<string, any> = {}) {
    return this.docs.filter((d) => this.matches(d, filter)).length;
  }

  async insertOne(doc: any) {
    const id = doc._id ? String(doc._id) : Math.random().toString(16).slice(2).padEnd(24, '0');
    const stored = { _id: id, ...structuredClone(doc) };
    this.checkUnique(stored);
    this.docs.push(stored);
    return { insertedId: id };
  }

  async insertMany(docs: any[]) {
    for (const d of docs) {
      await this.insertOne(d).catch(() => undefined);
    }
    return { insertedCount: docs.length };
  }

  async updateOne(filter: Record<string, any>, update: Record<string, any>, opts?: { upsert?: boolean }) {
    let doc = this.docs.find((d) => this.matches(d, filter));
    if (!doc) {
      if (!opts?.upsert) return { matchedCount: 0, modifiedCount: 0 };
      doc = { _id: Math.random().toString(16).slice(2).padEnd(24, '0'), ...structuredClone(filter) };
      if (update['$setOnInsert']) Object.assign(doc, structuredClone(update['$setOnInsert']));
      this.docs.push(doc);
    }
    if (update['$set']) Object.assign(doc, structuredClone(update['$set']));
    if (update['$inc']) {
      for (const [k, v] of Object.entries(update['$inc'])) {
        doc[k] = (Number(doc[k]) || 0) + Number(v);
      }
    }
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async findOneAndUpdate(filter: Record<string, any>, update: Record<string, any>, opts?: { upsert?: boolean }) {
    // Capture this operation's post-image before concurrent updates can advance it.
    const write = this.updateOne(filter, update, opts);
    const snapshot = this.findOne(filter);
    await write;
    return snapshot;
  }
}

function createIsolatedDb() {
  const collections = new Map<string, InMemoryCollection>([
    ['sansadSettings', new InMemoryCollection('sansadSettings', [['key']])],
    ['participants', new InMemoryCollection('participants', [['participantId']])],
    ['adminUsers', new InMemoryCollection('adminUsers', [['email']])],
    ['votingMotions', new InMemoryCollection('votingMotions', [['motionCode']])],
    ['eligibleVoterSnapshots', new InMemoryCollection('eligibleVoterSnapshots', [['motionId', 'participantId']])],
    ['acceptedVotes', new InMemoryCollection('acceptedVotes', [['motionId', 'participantId']])],
    ['parliamentarySessions', new InMemoryCollection('parliamentarySessions', [['house']])],
    ['parliamentaryActivities', new InMemoryCollection('parliamentaryActivities')],
    ['parliamentaryAnnouncements', new InMemoryCollection('parliamentaryAnnouncements')],
    ['auditLogs', new InMemoryCollection('auditLogs')],
    ['rateLimits', new InMemoryCollection('rateLimits', [['key']])],
  ]);

  return {
    client: { withSession: <T>(work: (session: { withTransaction: (write: () => T) => T }) => T) => work({ withTransaction: (write) => write() }) },
    collection(name: string) {
      if (!collections.has(name)) {
        collections.set(name, new InMemoryCollection(name));
      }
      return collections.get(name)!;
    },
  } as any;
}

async function seed125Participants(db: any) {
  for (let i = 1; i <= 75; i++) {
    const pid = `YDS-LS-${String(i).padStart(3, '0')}`;
    await db.collection('participants').insertOne({
      participantId: pid,
      internalEmail: `${pid.toLowerCase()}@mp.yds-sansad.internal`,
      firebaseUid: `uid-${pid}`,
      credentialStatus: 'GENERATED',
      accountStatus: 'ACTIVE',
      fullName: `LS MP ${i}`,
      house: 'LOK_SABHA',
      seatNumber: i,
      partyName: 'Test Party',
      bloc: i % 2 === 0 ? 'NDA' : 'INDIA',
      portfolio: 'MP',
      constituency: `Constituency ${i}`,
      state: 'Telangana',
      physicalAttendance: i <= 60 ? 'PRESENT' : 'ABSENT',
    });
  }
  for (let i = 1; i <= 50; i++) {
    const pid = `YDS-RS-${String(i).padStart(3, '0')}`;
    await db.collection('participants').insertOne({
      participantId: pid,
      internalEmail: `${pid.toLowerCase()}@mp.yds-sansad.internal`,
      firebaseUid: `uid-${pid}`,
      credentialStatus: 'GENERATED',
      accountStatus: 'ACTIVE',
      fullName: `RS MP ${i}`,
      house: 'RAJYA_SABHA',
      seatNumber: i,
      partyName: 'Test Party',
      bloc: i % 2 === 0 ? 'FEDERAL' : 'INDEPENDENT',
      portfolio: 'MP',
      constituency: 'State Nominee',
      state: 'Telangana',
      physicalAttendance: i <= 40 ? 'PRESENT' : 'ABSENT',
    });
  }
}

// Configure isolated token verifier for tests
setTestTokenVerifier(async (token: string) => {
  if (token === 'expired-token') throw new Error('UNAUTHORIZED: Token expired');
  if (token === 'invalid-token') throw new Error('UNAUTHORIZED: Invalid token');
  if (token.startsWith('mp:')) {
    const pid = token.slice(3);
    return { uid: `uid-${pid}`, email: `${pid.toLowerCase()}@mp.yds-sansad.internal`, emailVerified: true };
  }
  if (token.startsWith('google:')) {
    const email = token.slice(7);
    return { uid: `uid-${email}`, email, emailVerified: true, provider: 'google.com' };
  }
  if (token === 'random-firebase-user') {
    return { uid: 'uid-unlinked-stranger', email: 'unknown@example.invalid', emailVerified: true };
  }
  throw new Error('UNAUTHORIZED: Unknown token');
});

// ── Test Suite ──

test('Security: Password generator produces >=16 char high-entropy passwords', () => {
  const p1 = generateSecurePassword(18);
  const p2 = generateSecurePassword(18);
  assert.ok(p1.length >= 16);
  assert.notEqual(p1, p2);
  assert.match(p1, /[A-Z]/);
  assert.match(p1, /[a-z]/);
  assert.match(p1, /[0-9]/);
});

test('Security: Input sanitisation & NoSQL injection prevention', () => {
  const dirty = '<script>alert(1)</script>Hello <b>World</b>';
  assert.equal(sanitizePlainText(dirty), 'alert(1)Hello World');
  assert.throws(() => assertNoMongoOperators({ $ne: '' }), /Prohibited query operator/);
  assert.throws(() => assertNoMongoOperators({ nested: { $where: '1==1' } }), /Prohibited query operator/);
});

test('Security: Layered rate limiting blocks excessive requests', async () => {
  clearMemoryRateLimits();
  for (let i = 0; i < 5; i++) {
    const res = await enforceRateLimit({ key: 'test-rl', maxRequests: 5, windowMs: 10_000 });
    assert.equal(res.allowed, true);
  }
  const blocked = await enforceRateLimit({ key: 'test-rl', maxRequests: 5, windowMs: 10_000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test('Auth & RBAC: Unlinked Firebase account, unapproved Google admin, and permission boundaries', async () => {
  const db = createIsolatedDb();
  await seed125Participants(db);
  await db.collection('sansadSettings').insertOne({
    key: 'global',
    publicVisibility: 'COMING_SOON',
    participantPortalEnabled: true,
    houseAccessMode: 'DAY_02_LOK_SABHA',
    jointSittingAuthorized: false,
    emergencyVotingSuspended: false,
    stateVersion: 1,
  });

  await db.collection('adminUsers').insertOne({
    email: 'speaker@mjcollege.ac.in',
    role: 'ADMIN',
    status: 'ACTIVE',
    permissions: ['MP_SEARCH', 'LIVE_SPEAKER_UPDATE'],
    presidingRole: 'SPEAKER_LOK_SABHA',
  });

  await assert.rejects(
    () => openElectronicDivision('google:speaker@mjcollege.ac.in', '111111111111111111111111', db),
    /FORBIDDEN|UNAUTHORIZED/
  );

  await db.collection('adminUsers').insertOne({
    email: 'legacy@mjcollege.ac.in', role: 'SUPER_ADMIN', status: 'ACTIVE',
  });
  await assert.rejects(() => getAdminContextByToken('google:legacy@mjcollege.ac.in', db), /UNAUTHORIZED/);

  // Unlinked Firebase user rejected
  await assert.rejects(
    () => requireParticipantByToken('random-firebase-user', { dbOverride: db }),
    /UNAUTHORIZED/
  );

  // Unapproved Google user rejected
  await assert.rejects(
    () => getAdminContextByToken('google:unknown@example.invalid', db),
    /UNAUTHORIZED/
  );

  // Speaker has MP_SEARCH but NOT EVALUATION_SCORE_MGMT or SUPER_ADMIN
  const okSpeaker = await requireAdminPermission('google:speaker@mjcollege.ac.in', 'MP_SEARCH', db);
  assert.equal(okSpeaker.email, 'speaker@mjcollege.ac.in');

  await assert.rejects(
    () => requireAdminPermission('google:speaker@mjcollege.ac.in', 'EVALUATION_SCORE_MGMT', db),
    /FORBIDDEN/
  );
  await assert.rejects(
    () => requireSuperAdminContext('google:speaker@mjcollege.ac.in', db),
    /FORBIDDEN/
  );

  // Speaker can control Lok Sabha, CANNOT control Rajya Sabha
  await requirePresidingOfficer('google:speaker@mjcollege.ac.in', 'LOK_SABHA', db);
  await assert.rejects(
    () => requirePresidingOfficer('google:speaker@mjcollege.ac.in', 'RAJYA_SABHA', db),
    /FORBIDDEN/
  );

  // Permission revocation takes effect immediately
  await db.collection('adminUsers').updateOne(
    { email: 'speaker@mjcollege.ac.in' },
    { $set: { permissions: [] } }
  );
  await assert.rejects(
    () => requireAdminPermission('google:speaker@mjcollege.ac.in', 'MP_SEARCH', db),
    /FORBIDDEN/
  );
});

test('Presiding accounts are bound to their assigned House and verified identity', async () => {
  const db = createIsolatedDb();
  for (const [role, allowed] of [
    ['SPEAKER_LOK_SABHA', 'LOK_SABHA'],
    ['CHAIRMAN_RAJYA_SABHA', 'RAJYA_SABHA'],
    ['JOINT_PRESIDING_OFFICER', 'JOINT_SITTING'],
  ] as const) {
    const email = role.toLowerCase() + '@example.com';
    const token = 'google:' + email;
    await db.collection('adminUsers').insertOne({email, role: 'ADMIN', status: 'ACTIVE', presidingRole: role});
    for (const house of ['LOK_SABHA', 'RAJYA_SABHA', 'JOINT_SITTING'] as const) {
      if (house === allowed) await requirePresidingOfficer(token, house, db);
      else await assert.rejects(requirePresidingOfficer(token, house, db), /FORBIDDEN/);
    }
    await assert.rejects(requireSuperAdminContext(token, db), /FORBIDDEN/);
    await db.collection('adminUsers').updateOne({email}, { $set: { firebaseUid: 'different-user' } });
    await assert.rejects(getAdminContextByToken(token, db), /UNAUTHORIZED/);
  }
  await assert.rejects(getAdminContextByToken('expired-token', db), /UNAUTHORIZED/);
  await assert.rejects(getAdminContextByToken('invalid-token', db), /UNAUTHORIZED/);
});

test('Public Visibility: COMING_SOON hides all unpublished speakers, results, and seats', async () => {
  const db = createIsolatedDb();
  await seed125Participants(db);
  await db.collection('sansadSettings').insertOne({
    key: 'global',
    publicVisibility: 'COMING_SOON',
    participantPortalEnabled: false,
    houseAccessMode: 'LOCKED',
    jointSittingAuthorized: false,
    emergencyVotingSuspended: false,
    stateVersion: 1,
  });

  const pub = await getPublicSansadLiveState(db);
  assert.equal(pub.published, false);
  assert.equal(pub.publicVisibility, 'COMING_SOON');
  assert.equal((pub as any).seats, undefined);
  assert.equal((pub as any).session, undefined);
});

test('House Access Modes: Cross-House blocking & Suspended MP rejection', async () => {
  const db = createIsolatedDb();
  await seed125Participants(db);
  await db.collection('sansadSettings').insertOne({
    key: 'global',
    publicVisibility: 'LIVE',
    participantPortalEnabled: true,
    houseAccessMode: 'DAY_02_LOK_SABHA',
    jointSittingAuthorized: false,
    emergencyVotingSuspended: false,
    stateVersion: 1,
  });

  // LS MP allowed
  const lsCtx = await requireParticipantByToken('mp:YDS-LS-001', { dbOverride: db });
  assert.equal(lsCtx.canVoteInActiveMode, true);

  // RS MP blocked on Day 02 Lok Sabha
  await assert.rejects(
    () => requireParticipantByToken('mp:YDS-RS-001', { dbOverride: db }),
    /HOUSE_RESTRICTED/
  );

  // Suspended MP blocked
  await db.collection('participants').updateOne(
    { participantId: 'YDS-LS-002' },
    { $set: { accountStatus: 'SUSPENDED' } }
  );
  await assert.rejects(
    () => requireParticipantByToken('mp:YDS-LS-002', { dbOverride: db }),
    /ACCOUNT_SUSPENDED/
  );

  // Orientation disables voting
  const orientSettings: SansadSettingsDoc = {
    key: 'global',
    publicVisibility: 'LIVE',
    participantPortalEnabled: true,
    houseAccessMode: 'DAY_01_ORIENTATION',
    jointSittingAuthorized: false,
    jointSittingPresidingOfficer: null,
    emergencyVotingSuspended: false,
    stateVersion: 2,
    updatedAt: '',
    updatedBy: 'super',
  };
  const orientAccess = isParticipantAllowedInMode('LOK_SABHA', orientSettings);
  assert.equal(orientAccess.allowed, true);
  assert.equal(orientAccess.canVote, false);
});

test('Voting Math: Abstentions excluded from Ayes/Noes, non-voters not abstentions, ties handled', () => {
  // 40 Aye, 20 No, 10 Abstain, 5 Did not vote = 75 eligible
  const t1 = computeDivisionTally({
    eligibleCount: 75,
    aye: 40,
    no: 20,
    abstain: 10,
    majorityType: 'SIMPLE_PRESENT_AND_VOTING',
    house: 'LOK_SABHA',
    physicallyPresentCount: 60,
  });
  assert.equal(t1.totalVotes, 70);
  assert.equal(t1.notVoted, 5);
  assert.equal(t1.presentAndVoting, 60);
  assert.equal(t1.outcome, 'CARRIED');
  assert.equal(t1.quorumSatisfied, true);

  // Tie without casting vote -> TIED; with Chair Aye -> CARRIED
  const tTie = computeDivisionTally({
    eligibleCount: 50,
    aye: 20,
    no: 20,
    abstain: 5,
    majorityType: 'SIMPLE_PRESENT_AND_VOTING',
    house: 'RAJYA_SABHA',
    physicallyPresentCount: 45,
  });
  assert.equal(tTie.outcome, 'TIED');

  const tTieBroken = computeDivisionTally({
    eligibleCount: 50,
    aye: 20,
    no: 20,
    abstain: 5,
    majorityType: 'SIMPLE_PRESENT_AND_VOTING',
    house: 'RAJYA_SABHA',
    physicallyPresentCount: 45,
    castingVoteChoice: 'AYE',
  });
  assert.equal(tTieBroken.outcome, 'CARRIED');
});

test('Concurrent Load & Voting Integrity: 75 LS, 50 RS, 125 Joint Sitting & 20 Duplicate Race Requests', async (t) => {
  t.mock.method(ownerIdentity, 'matches', (email: unknown) => email === 'owner@example.invalid');
  clearMemoryRateLimits();
  const db = createIsolatedDb();
  await seed125Participants(db);
  await db.collection('adminUsers').insertOne({
    email: 'owner@example.invalid',
    firebaseUid: 'uid-owner@example.invalid',
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
  });

  // Scenario A: 75 Lok Sabha MPs vote concurrently
  await db.collection('sansadSettings').insertOne({
    key: 'global',
    publicVisibility: 'LIVE',
    participantPortalEnabled: true,
    houseAccessMode: 'DAY_02_LOK_SABHA',
    jointSittingAuthorized: false,
    emergencyVotingSuspended: false,
    stateVersion: 1,
  });

  const lsMotionId = '111111111111111111111111';
  await db.collection('votingMotions').insertOne({
    _id: lsMotionId,
    motionCode: 'DIV-0001',
    title: 'Lok Sabha Concurrent Bill',
    question: 'Pass Bill?',
    house: 'LOK_SABHA',
    motionType: 'ORDINARY_BILL',
    majorityType: 'SIMPLE_PRESENT_AND_VOTING',
    durationSec: 300,
    status: 'APPROVED',
  });

  await openElectronicDivision('google:owner@example.invalid', lsMotionId, db);

  const tStartA = performance.now();
  const lsResults = await Promise.all(
    Array.from({ length: 75 }, (_, idx) => {
      const pid = `YDS-LS-${String(idx + 1).padStart(3, '0')}`;
      const choice = idx < 45 ? 'AYE' : idx < 65 ? 'NO' : 'ABSTAIN';
      return submitElectronicVote(`mp:${pid}`, {
        motionId: lsMotionId,
        choice,
        idempotencyKey: `k-${pid}`,
        dbOverride: db,
      });
    })
  );
  const lsDurationMs = Math.round((performance.now() - tStartA) * 100) / 100;
  assert.equal(lsResults.filter((r) => r.accepted).length, 75);

  const closedLs = await closeElectronicDivision('google:owner@example.invalid', lsMotionId, db);
  assert.equal(closedLs.tally.aye, 45);
  assert.equal(closedLs.tally.no, 20);
  assert.equal(closedLs.tally.abstain, 10);
  assert.equal(closedLs.tally.outcome, 'CARRIED');

  clearMemoryRateLimits();
  await db.collection('sansadSettings').updateOne({key:'global'}, {$set:{houseAccessMode:'DAY_03_RAJYA_SABHA'}});
  const rsMotionId = '333333333333333333333333';
  await db.collection('votingMotions').insertOne({
    _id:rsMotionId, motionCode:'DIV-RS', title:'Rajya Sabha test division', question:'Pass Bill?',
    house:'RAJYA_SABHA',motionType:'ORDINARY_BILL',majorityType:'SIMPLE_PRESENT_AND_VOTING',durationSec:300,status:'APPROVED'
  });
  await openElectronicDivision('google:owner@example.invalid', rsMotionId, db);
  const rsVotes = await Promise.all(Array.from({length:50}, (_, i) =>
    submitElectronicVote('mp:YDS-RS-'+String(i+1).padStart(3,'0'), {motionId:rsMotionId, choice:'AYE', dbOverride:db})
  ));
  assert.equal(rsVotes.filter(v => v.accepted).length,50);
  const rsClosed = await closeElectronicDivision('google:owner@example.invalid', rsMotionId, db);
  assert.equal(rsClosed.tally.aye,50);

  // Scenario D: 20 simultaneous duplicate requests for the same MP in Joint Sitting (125 MPs)
  clearMemoryRateLimits();
  await db.collection('sansadSettings').updateOne(
    { key: 'global' },
    { $set: { houseAccessMode: 'JOINT_SITTING', jointSittingAuthorized: true } }
  );
  const jsMotionId = '222222222222222222222222';
  await db.collection('votingMotions').insertOne({
    _id: jsMotionId,
    motionCode: 'DIV-0002',
    title: 'Joint Sitting Concurrent Bill',
    question: 'Pass Joint Bill?',
    house: 'JOINT_SITTING',
    motionType: 'ORDINARY_BILL',
    majorityType: 'SIMPLE_PRESENT_AND_VOTING',
    durationSec: 300,
    status: 'APPROVED',
  });
  await openElectronicDivision('google:owner@example.invalid', jsMotionId, db);

  // 10 simultaneous attempts for YDS-LS-001 with different choices (tests DB unique index race protection)
  const dupPromises = Array.from({ length: 20 }, (_, i) =>
    submitElectronicVote('mp:YDS-LS-001', {
      motionId: jsMotionId,
      choice: i % 2 === 0 ? 'AYE' : 'NO',
      dbOverride: db,
    }).catch((e) => ({ error: e.message }))
  );
  const dupResults = await Promise.all(dupPromises);
  const storedForOne = await db
    .collection('acceptedVotes')
    .countDocuments({ motionId: jsMotionId, participantId: 'YDS-LS-001' });
  assert.equal(storedForOne, 1, `Zero duplicate accepted votes allowed for same MP (sample: ${JSON.stringify(dupResults[0])})`);

  // Remaining 124 MPs vote concurrently
  const tStartC = performance.now();
  const jsRest = await Promise.all([
    ...Array.from({ length: 74 }, (_, idx) => {
      const pid = `YDS-LS-${String(idx + 2).padStart(3, '0')}`;
      return submitElectronicVote(`mp:${pid}`, { motionId: jsMotionId, choice: 'AYE', dbOverride: db });
    }),
    ...Array.from({ length: 50 }, (_, idx) => {
      const pid = `YDS-RS-${String(idx + 1).padStart(3, '0')}`;
      return submitElectronicVote(`mp:${pid}`, { motionId: jsMotionId, choice: 'NO', dbOverride: db });
    }),
  ]);
  const jsDurationMs = Math.round((performance.now() - tStartC) * 100) / 100;
  assert.equal(jsRest.filter((r) => r.accepted).length, 124);

  const totalJointVotes = await db.collection('acceptedVotes').countDocuments({ motionId: jsMotionId });
  assert.equal(totalJointVotes, 125);

  console.log(
    `[LoadTestMetrics] 75-LS-Concurrent: ${lsDurationMs}ms | 124-Joint-Concurrent: ${jsDurationMs}ms | Zero duplicate votes verified`
  );
});

test('Eight judges can score both Houses independently and revise their own scores', async () => {
  const { upsertEvaluationScore } = await import('../services/sansad-divisions');
  const { judgingRoster } = await import('../services/judges');
  const db = createIsolatedDb();
  const previousDb = globalThis._ydsMongoDb;
  const previousInit = globalThis._ydsInitialized;
  globalThis._ydsMongoDb = db;
  globalThis._ydsInitialized = true;
  try {
    await seed125Participants(db);
    const members = await db.collection('participants').find({}).toArray();
    const ballot = { oratory: 19, research: 20, diplomacy: 21, parliamentaryConduct: 22 };
    await Promise.all(Array.from({ length: 8 }, async (_, i) => {
      const email = 'judge' + i + '@example.invalid';
      await db.collection('judges').insertOne({ _id: email });
      const token = 'google:' + email;
      for (const member of members) {
        await upsertEvaluationScore(token, { ...ballot, participantId: member.participantId, research: i });
      }
      await upsertEvaluationScore(token, { ...ballot, participantId: members[0].participantId, research: i+1 });
      const roster = await judgingRoster(token);
      assert.equal(roster.length, 125);
      for (const member of roster) {
        assert.equal(member.scores?.['research'], member.id === members[0].participantId ? i+1 : i);
      }
    }));
    assert.equal(await db.collection('evaluations').countDocuments(), 1000);
  } finally {
    globalThis._ydsMongoDb = previousDb;
    globalThis._ydsInitialized = previousInit;
  }
});
