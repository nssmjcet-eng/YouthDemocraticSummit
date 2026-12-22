import { sponsorWebsite } from '@/config/sponsors';
import { requireRateLimit, hashIdentifier } from './rate-limit';
import { identityKeys, duplicateNotice } from "@/config/delegation-identity";
import { createHash } from 'node:crypto';
import { MongoServerError, ObjectId } from 'mongodb';
import type { RegistrationRequest } from '@/config/registration';
import { getMongoDb } from './mongo-client';
import { uploadImageToGridFS } from './gridfs';
import { requireAdminByToken } from './auth';
import { YDS_CONFIG } from '@/config/yds';
import { getPublicAnnouncement, enforceRegistrationOpen } from './announcement';

let publicDataCache: {
  pending: ReturnType<typeof readPublicData>;
  cachedAt: number;
} | null = null;
const CACHE_TTL_MS = 10_000;

export function invalidatePublicDataCache() {
  publicDataCache = null;
}

export async function fetchPublication() {
  const db = await getMongoDb();
  const [settingsDoc, awards] = await Promise.all([
    db.collection('settings').findOne({ key: 'results' }),
    db.collection<{status:string; category:string; nominees:{fullName:string;rank:number;photoId?:string}[]}>('awardShortlists').find({status:'PUBLISHED'}, {projection:{
      _id:0, category:1, 'nominees.fullName':1, 'nominees.rank':1, 'nominees.photoId':1
    }}).sort({category:1}).toArray()
  ]);
  const resultsReleased = settingsDoc?.['released'] === true;

  const resultStage = settingsDoc?.['stage'] === "shortlist" ? "shortlist" : "final";
  const results = resultsReleased && Array.isArray(settingsDoc?.['publishedTeams']) ? settingsDoc['publishedTeams'] : resultsReleased
    && resultStage === "final" ? (await db.collection('applications').find({status:"ACCEPTED"}, {projection:{temporaryTeamName:1,"teamLeader.fullName":1,"teamLeader.collegeName":1,"members.fullName":1,assignedPartyName:1}}).sort({temporaryTeamName:1}).toArray()).map((a) => ({
        id: a._id.toString(),
        teamName: (a['temporaryTeamName'] as string) || 'Team',
        memberNames: [a['teamLeader']?.fullName,...(a['members'] || []).map((m:{fullName?:string})=>m.fullName)].filter(Boolean),
        leaderName: ((a['teamLeader'] as any)?.fullName as string) || '',
        collegeName: ((a['teamLeader'] as any)?.collegeName as string) || '',
        assignedPartyName: (a['assignedPartyName'] as string) || null,
      }))
    : [];

  return { resultsReleased, resultStage, results, awards: awards.map(({ category, nominees }) => ({ category, nominees })) };
}

export async function fetchPublicData(bypassCache = false) {
  if (!bypassCache && publicDataCache && Date.now() - publicDataCache.cachedAt < CACHE_TTL_MS) {
    return publicDataCache.pending;
  }

  // A burst of requests should share the same directory read. A failed or
  // invalidated read must never replace a newer one.
  const pending = readPublicData();
  publicDataCache = { pending, cachedAt: Date.now() };
  try {
    return await pending;
  } catch (error) {
    if (publicDataCache?.pending === pending) publicDataCache = null;
    throw error;
  }
}

async function readPublicData() {
  const db = await getMongoDb();

  const [publication, parties, sponsors, organisers, coOrganisers, developers, announcementData] = await Promise.all([
    fetchPublication(),
    db.collection('parties').find({}).sort({ sortOrder: 1 }).toArray(),
    db.collection('sponsors').find({ isActive: true }).sort({ displayOrder: 1 }).toArray(),
    db.collection('organisers').find({ isActive: true }).sort({ displayOrder: 1 }).toArray(),
    db.collection('coOrganisers').find({ isActive: true }).sort({ displayOrder: 1 }).toArray(),
    db.collection('developers').find({ linkedinUrl: { $ne: 'https://www.linkedin.com/in/mirza-zohair/' } }).sort({ displayOrder: 1 }).toArray(),
    getPublicAnnouncement(),
  ]);

  const publicData = {
    ...publication,
    announcement: announcementData,
    parties: parties.map((p) => ({
      id: p._id.toString(),
      name: p['name'] as string,
      abbreviation: (p['abbreviation'] as string) || null,
      ideology: (p['ideology'] as string) || null,
      logoId: (p['logoId'] as string) || null,
      sortOrder: (p['sortOrder'] as number) ?? 99,
      classification:
        ((p['classification'] as string) === 'INC' ? 'I.N.D.I.A' : (p['classification'] as string)) || null,
      formationDate: (p['formationDate'] as string) || null,
      historyDescription: (p['historyDescription'] as string) || null,
    })),
    sponsors: sponsors.map((s) => ({
      id: s._id.toString(),
      name: s['name'] as string,
      category: String(s['category'] || 'Other Sponsor'),
      websiteUrl: sponsorWebsite(s['websiteUrl']),
      logoId: (s['logoId'] as string) || null,
      displayOrder: (s['displayOrder'] as number) ?? 99,
    })),
    organisers: organisers.map((o) => ({
      id: o._id.toString(),
      name: o['name'] as string,
      designation: (o['designation'] as string) || '',
      photoId: (o['photoId'] as string) || null,
      displayOrder: (o['displayOrder'] as number) ?? 99,
      committeeGroup: String(o['committeeGroup'] || ''),
      linkedinUrl: (o['linkedinUrl'] as string) || null,
    })),
    coOrganisers: coOrganisers.map((o) => ({
      id: o._id.toString(),
      name: o['name'] as string,
      designation: (o['designation'] as string) || '',
      photoId: (o['photoId'] as string) || null,
      displayOrder: (o['displayOrder'] as number) ?? 99,
      committeeGroup: String(o['committeeGroup'] || ''),
      linkedinUrl: (o['linkedinUrl'] as string) || null,
    })),
    developers: developers.map((d) => ({
      id: d._id.toString(),
      name: d['name'] as string,
      githubUrl: (d['githubUrl'] as string) || null,
      linkedinUrl: (d['linkedinUrl'] as string) || null,
      role: (d['role'] as string) || null,
      contribution: (d['contribution'] as string) || null,
      photoId: (d['photoId'] as string) || null,
      displayOrder: (d['displayOrder'] as number) ?? 99,
    })),
  };

  return publicData;
}

export async function fetchPartyById(id: string) {
  const db = await getMongoDb();
  let party;
  try {
    party = await db.collection('parties').findOne({ _id: new ObjectId(id) });
  } catch {
    return null;
  }
  if (!party) return null;

  // If results are released, also return assigned team info
  const settings = await db.collection('settings').findOne({ key: 'results' });
  const resultsReleased = settings?.['released'] === true && settings['stage'] !== "shortlist";
  const published = resultsReleased && Array.isArray(settings?.['publishedTeams'])
    ? settings['publishedTeams'].find(team => team.assignedPartyName === party['name'])
    : null;
  const assignedTeamName = resultsReleased && !Array.isArray(settings?.['publishedTeams'])
    ? party['assignedTeamName'] || null : published?.teamName || null;

  return {
    id: party._id.toString(),
    name: party['name'] as string,
    abbreviation: (party['abbreviation'] as string) || null,
    ideology: (party['ideology'] as string) || null,
    historyDescription: (party['historyDescription'] as string) || null,
    logoId: (party['logoId'] as string) || null,
    classification:
      ((party['classification'] as string) === 'INC' ? 'I.N.D.I.A' : (party['classification'] as string)) || null,
    formationDate: (party['formationDate'] as string) || null,
    assignedTeamName,
    resultsReleased,
  };
}


export async function submitRegistration(data: RegistrationRequest, clientAddress?: string) {
  await enforceRegistrationOpen();

  const db = await getMongoDb();

  // Allow a burst from a shared college network while bounding rotating emails.
  if (clientAddress) {
    await requireRateLimit({ db, key: 'registration-ip:' + hashIdentifier(clientAddress), maxRequests: 60, windowMs: 60_000 });
  }
  const cleanLeaderEmail = data.teamLeader.email.trim().toLowerCase();
  await requireRateLimit({db, key:'registration:'+hashIdentifier(cleanLeaderEmail), maxRequests:12, windowMs:60_000});
  const applicationObjectId = new ObjectId(createHash('sha256').update(cleanLeaderEmail).digest('hex').slice(0, 24));
  const duplicate = await db.collection('applications').findOne({
    'teamLeader.email': { $regex: new RegExp(`^${cleanLeaderEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });
  if (duplicate) {
    if (data.requestId && duplicate['requestId'] === data.requestId) {
      return { success: true, applicationId: String(duplicate['applicationId']) };
    }
    throw new Error('DUPLICATE: An application with this team leader email already exists');
  }

  const identities = identityKeys(data,true);
  const apps = db.collection("applications");
  await apps.createIndex({identityKeys:1},{unique:true,sparse:true});
  const existing = await apps.findOne({identityKeys:{$in:identities}});
  if(existing)throw new Error("DUPLICATE: "+duplicateNotice);
  // Keep older applications intact while checking them under the same normalization.
  const known = new Set(identities);
  const old = apps.find({identityKeys:{$exists:false}},{projection:{applicationEmail:1,teamLeader:1,members:1}});
  for await (const prior of old) {
    if(identityKeys({applicationEmail:prior['applicationEmail'],teamLeader:prior['teamLeader'],members:prior['members']}).some(key=>known.has(key)))throw new Error("DUPLICATE: "+duplicateNotice);
  }

  // Atomic counter for unique sequential application IDs
  const counterDoc = await db.collection('settings').findOneAndUpdate(
    { key: 'application_counter' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  const count = counterDoc?.['seq'] ?? ((await db.collection('applications').countDocuments()) + 1);
  const applicationId = `${YDS_CONFIG.applicationPrefix}-${String(count).padStart(4, '0')}`;
  const now = new Date().toISOString();

  const doc = {
    _id: applicationObjectId,
    identityKeys: identities,
    requestId: data.requestId,
    applicationId,
    temporaryTeamName: data.temporaryTeamName.trim(),
    applicationEmail: data.applicationEmail.trim().toLowerCase(),
    teamLeader: {
      fullName: data.teamLeader.fullName || '',
      email: cleanLeaderEmail.toLowerCase(),
      contactNumber: data.teamLeader.contactNumber || '',
      collegeName: data.teamLeader.collegeName || '',
      yearOfStudy: data.teamLeader.yearOfStudy || '',
      yearOfStudyOther: data.teamLeader.yearOfStudyOther || '',
      courseBranch: data.teamLeader.courseBranch || '',
    },
    members: data.members.map((m) => ({
      fullName: m.fullName || '',
      contactNumber: m.contactNumber || '',
      email: m.email || '',
      college: m.college || '',
      yearOfStudy: m.yearOfStudy || '',
      courseBranch: m.courseBranch || '',
    })),
    experience: {
      hasNssMjcetMun: Boolean(data.experience.hasNssMjcetMun),
      munEventDetails: data.experience.munEventDetails || '',
      strongestAreas: data.experience.strongestAreas || [],
      otherExperience: data.experience.otherExperience || '',
    },
    politicalAgenda: data.politicalAgenda.trim(),
    declarations: data.declarations,
    submittedAt: now,
    status: 'PENDING',
    adminNotes: '',
    assignedPartyId: null,
    assignedPartyName: null,
    reviewedAt: null,
    reviewedBy: null,
    auditLog: [
      {
        action: 'Application Submitted',
        timestamp: now,
        details: 'Initial submission received via YDS 2026 registration form',
      },
    ],
  };

  try {
    await db.collection('applications').insertOne(doc);
  } catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    const saved = await db.collection('applications').findOne({ _id: applicationObjectId });
    if (!saved) throw new Error("DUPLICATE: "+duplicateNotice);
    if (data.requestId && saved['requestId'] === data.requestId) {
      return { success: true, applicationId: String(saved['applicationId']) };
    }
    throw new Error('DUPLICATE: An application with this team leader email already exists.');
  }
  return { success: true, applicationId };
}

export async function processImageUpload(
  idToken: string,
  filename: string,
  contentType: string,
  base64: string,
  kind?: 'logo' | 'portrait',
) {
  await requireAdminByToken(idToken);
  const buffer = Buffer.from(base64, 'base64');
  const result = await uploadImageToGridFS(buffer, filename, contentType, kind);
  invalidatePublicDataCache();
  return { id: result.id, url: `/api/images/${result.id}` };
}

export async function hasVerifiedRegistration(idToken: string) {
  const { verifyIdTokenServer } = await import('./firebase-admin');
  const account = await verifyIdTokenServer(idToken, { checkRevoked: true });
  if (!account.emailVerified || !account.email) return false;
  const email = account.email.trim().toLowerCase();
  const db = await getMongoDb();
  const registration = await db.collection('applications').findOne(
    { $or: [{ identityKeys: 'email:' + email }, { applicationEmail: email }, { 'teamLeader.email': email }, { 'members.email': email }] },
    { projection: { _id: 1 }, collation: { locale: 'en', strength: 2 } }
  );
  return Boolean(registration);
}
