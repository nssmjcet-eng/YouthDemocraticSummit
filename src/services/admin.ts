import { ownerIdentity } from './owner.server';
import { committeeSections } from "@/config/committee";
import {requireAdminPermission} from './sansad-auth';
import { MongoServerError, ObjectId } from 'mongodb';
import { sponsorCategories, sponsorFields, sponsorId, sponsorMove, sponsorTier, sponsorWebsite, type ManagedSponsor } from '@/config/sponsors';
import { getMongoDb } from './mongo-client';
import { requireAdminByToken, requireSuperAdminByToken } from './auth';
import { YDS_CONFIG } from '@/config/yds';

import { invalidatePublicDataCache } from './public';

export async function getApplications(
  idToken: string,
  filterOrOptions?: string | {
    statusFilter?: string;
    page?: number;
    pageSize?: number;
    searchQuery?: string;
  },
) {
  await requireAdminPermission(idToken,'REGISTRATION_MONITORING');
  const db = await getMongoDb();

  const options = typeof filterOrOptions === 'string'
    ? { statusFilter: filterOrOptions }
    : filterOrOptions || {};

  const { statusFilter, page, pageSize = 20, searchQuery } = options;

  const filter: Record<string, unknown> = {};
  if (statusFilter && statusFilter !== 'ALL') {
    filter['status'] = statusFilter;
  }

  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter['$or'] = [
      { applicationId: regex },
      { temporaryTeamName: regex },
      { 'teamLeader.fullName': regex },
      { 'teamLeader.email': regex },
      { 'teamLeader.collegeName': regex },
    ];
  }

  if (typeof page === 'number' && page > 0) {
    const skip = (page - 1) * pageSize;
    const totalCount = await db.collection('applications').countDocuments(filter);
    const docs = await db
      .collection('applications')
      .find(filter)
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .toArray();

    return {
      applications: docs.map((d) => ({
        id: d._id.toString(),
        ...d,
        _id: undefined,
      })),
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
    };
  }

  const docs = await db
    .collection('applications')
    .find(filter)
    .sort({ submittedAt: -1 })
    .toArray();
  return docs.map((d) => ({
    id: d._id.toString(),
    ...d,
    _id: undefined,
  }));
}

export async function getApplication(idToken: string, id: string) {
  await requireAdminPermission(idToken,'REGISTRATION_MONITORING');
  const db = await getMongoDb();
  const doc = await db.collection('applications').findOne({ _id: new ObjectId(id) });
  if (!doc) throw new Error('Application not found');
  return { id: doc._id.toString(), ...doc, _id: undefined };
}

export async function updateApplicationStatus(
  idToken: string,
  id: string,
  status: 'ACCEPTED' | 'SHORTLISTED' | 'WAITLISTED' | 'DECLINED' | 'PENDING',
  adminNotes?: string,
) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();

  const app = await db.collection('applications').findOne({ _id: new ObjectId(id) });
  const teamName = app?.['temporaryTeamName'] || 'Unknown Team';
  const prevStatus = app?.['status'] || 'UNKNOWN';

  const logEntry = {
    action: `Status changed to ${status} for "${teamName}" (was ${prevStatus})`,
    timestamp: new Date().toISOString(),
    adminEmail: admin.email,
    details: adminNotes ? `Admin notes: ${adminNotes}` : `Team: "${teamName}" status changed from ${prevStatus} to ${status}`,
  };

  const updated = await db.collection('applications').updateOne(
    { _id: new ObjectId(id), ...(status === 'ACCEPTED' ? {status: {$in:['SHORTLISTED','WAITLISTED','ACCEPTED']}} : {}) },
    {
      $set: {
        status,
        adminNotes: adminNotes || '',
        reviewedAt: new Date().toISOString(),
        reviewedBy: admin.email,
      },
      $push: { auditLog: logEntry } as any,
    },
  );

  if (!updated.matchedCount) throw new Error('Only shortlisted or waitlisted teams can be confirmed as finalists.');
  await db.collection('auditLogs').insertOne({
    collection: 'applications',
    documentId: id,
    action: logEntry.action,
    adminEmail: admin.email,
    timestamp: logEntry.timestamp,
    details: logEntry.details,
    teamName,
    previousStatus: prevStatus,
    newStatus: status,
  });

  invalidatePublicDataCache();
  return { success: true };
}

export async function allocateParty(idToken: string, applicationId: string, partyId: string) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();

  const party = await db.collection('parties').findOne({ _id: new ObjectId(partyId) });
  if (!party) throw new Error('Party not found');
  if (party['assignedTeamId'] && party['assignedTeamId'] !== applicationId) {
    throw new Error('CONFLICT: Party already allocated to another team');
  }

  const app = await db.collection('applications').findOne({ _id: new ObjectId(applicationId) });
  if (!app) throw new Error('Application not found');
  if (app['status'] !== 'ACCEPTED') throw new Error('Only ACCEPTED teams can be allocated a party');

  if (app['assignedPartyId']) {
    await db.collection('parties').updateOne(
      { _id: new ObjectId(app['assignedPartyId'] as string) },
      { $set: { assignedTeamId: null, assignedTeamName: null } },
    );
  }

  const now = new Date().toISOString();
  await db.collection('parties').updateOne(
    { _id: new ObjectId(partyId) },
    { $set: { assignedTeamId: applicationId, assignedTeamName: app['temporaryTeamName'] } },
  );

  await db.collection('applications').updateOne(
    { _id: new ObjectId(applicationId) },
    {
      $set: { assignedPartyId: partyId, assignedPartyName: party['name'] },
      $push: {
        auditLog: {
          action: `Party allocated: ${party['name']}`,
          timestamp: now,
          adminEmail: admin.email,
        },
      } as any,
    },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'applications',
    documentId: applicationId,
    action: `Allocated party "${party['name']}" to team "${app['temporaryTeamName']}"`,
    adminEmail: admin.email,
    timestamp: now,
    details: `Allocated party "${party['name']}" (${party['abbreviation'] || ''}) to application ID ${applicationId}`,
  });

  invalidatePublicDataCache();
  return { success: true };
}

export async function getParties(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();
  const docs = await db.collection('parties').find({}).sort({ sortOrder: 1 }).toArray();
  return docs.map((d) => ({
    id: d._id.toString(),
    ...d,
    classification: d['classification'] === 'INC' ? 'I.N.D.I.A' : d['classification'],
    _id: undefined,
  }));
}

export async function upsertParty(
  idToken: string,
  partyData: {
    id?: string;
    name: string;
    abbreviation?: string;
    ideology?: string;
    historyDescription?: string;
    logoId?: string;
    sortOrder?: number;
    classification?: string;
    formationDate?: string;
  },
) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  const now = new Date().toISOString();

  const payload = {
    name: partyData.name,
    abbreviation: partyData.abbreviation || null,
    ideology: partyData.ideology || null,
    historyDescription: partyData.historyDescription || null,
    logoId: partyData.logoId || null,
    sortOrder: partyData.sortOrder ?? 99,
    classification: partyData.classification || null,
    formationDate: partyData.formationDate || null,
    updatedAt: now,
  };

  if (partyData.id) {
    await db.collection('parties').updateOne({ _id: new ObjectId(partyData.id) }, { $set: payload });
    await db.collection('auditLogs').insertOne({
      collection: 'parties',
      documentId: partyData.id,
      action: `Updated party "${partyData.name}"`,
      adminEmail: admin.email,
      timestamp: now,
      details: `Updated party "${partyData.name}" (${partyData.abbreviation || 'No abbreviation'}) · Alliance: ${partyData.classification || 'INDEPENDENT'}`,
    });
    invalidatePublicDataCache();
    return { id: partyData.id };
  } else {
    const result = await db.collection('parties').insertOne({
      ...payload,
      assignedTeamId: null,
      assignedTeamName: null,
      createdAt: now,
    });
    await db.collection('auditLogs').insertOne({
      collection: 'parties',
      documentId: result.insertedId.toString(),
      action: `Created party "${partyData.name}"`,
      adminEmail: admin.email,
      timestamp: now,
      details: `Created new party "${partyData.name}" (${partyData.abbreviation || 'No abbreviation'}) · Alliance: ${partyData.classification || 'INDEPENDENT'}`,
    });
    invalidatePublicDataCache();
    return { id: result.insertedId.toString() };
  }
}

export async function deleteParty(idToken: string, id: string) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  const party = await db.collection('parties').findOne({ _id: new ObjectId(id) });
  const partyName = party?.['name'] || id;
  await db.collection('parties').deleteOne({ _id: new ObjectId(id) });
  await db.collection('auditLogs').insertOne({
    collection: 'parties',
    documentId: id,
    action: `Deleted party "${partyName}"`,
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Deleted party "${partyName}" from Parties Master`,
  });
  invalidatePublicDataCache();
  return { success: true };
}

export async function getSponsors(idToken: string) {
  await requireAdminPermission(idToken, "SPONSOR_MANAGEMENT");
  const db = await getMongoDb();
  const docs = await db.collection<Omit<ManagedSponsor, "id">>("sponsors")
    .find({}).sort({ displayOrder: 1, _id: 1 }).toArray();
  return docs.map((d): ManagedSponsor => ({
    id: d._id.toString(), name: d.name, category: d.category || "Other Sponsor",
    websiteUrl: d.websiteUrl || null, description: d.description ?? "",
    logoId: d.logoId || null, displayOrder: d.displayOrder ?? 99, isActive: d.isActive === true,
  }));
}

export async function upsertSponsor(idToken: string, input: unknown) {
  const admin = await requireAdminPermission(idToken, "SPONSOR_MANAGEMENT");
  const data = sponsorFields.parse(input);
  const db = await getMongoDb();
  const sponsors = db.collection("sponsors");
  const id = data.id ? new ObjectId(data.id) : new ObjectId();
  const previous = data.id ? await sponsors.findOne({ _id: id }) : null;
  if (data.id && !previous) throw new Error("Sponsor no longer exists.");
  if (!sponsorCategories.includes(data.category) && previous?.["category"] !== data.category) {
    throw new Error("Select a sponsorship category.");
  }
  const key = (name: string) => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const nameKey = key(data.name);
  const duplicate = "A sponsor with this name already exists.";
  // Old documents keep their original fields. Serialize competing new names via a unique index.
  await sponsors.createIndex({nameKey:1},{unique:true, sparse:true});
  const earlier = await sponsors.find({nameKey:{$exists:false}, _id:{$ne:id}}, {projection:{name:1}}).toArray();
  if (earlier.some(s=>key(String(s["name"] || "")) === nameKey)) throw new Error(duplicate);
  if (data.logoId && data.logoId !== previous?.["logoId"]) {
    const logo = await db.collection("images.files").findOne({_id:new ObjectId(data.logoId)},{projection:{_id:1}});
    if (!logo) throw new Error("Upload a valid sponsor logo.");
  }
  const now = new Date().toISOString();
  const payload = {
    name: data.name, nameKey, category: data.category,
    websiteUrl: data.websiteUrl === undefined ? previous?.["websiteUrl"] ?? null : sponsorWebsite(data.websiteUrl),
    description: data.description ?? previous?.["description"] ?? null,
    logoId: data.logoId === undefined ? previous?.["logoId"] ?? null : data.logoId,
    displayOrder: data.displayOrder ?? previous?.["displayOrder"] ?? 99,
    isActive: data.isActive ?? previous?.["isActive"] ?? true, updatedAt: now,
  };
  try {
    if (data.id) {
      const updated = await sponsors.updateOne({_id:id},{$set:payload});
      if (!updated.matchedCount) throw new Error("Sponsor no longer exists.");
    } else {
      await sponsors.insertOne({ _id:id, ...payload, createdAt:now });
    }
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) throw new Error(duplicate);
    throw error;
  }
  invalidatePublicDataCache();
  const verb = data.id ? "Updated" : "Created";
  await db.collection("auditLogs").insertOne({
    collection:"sponsors", documentId:id.toString(), action:verb+' sponsor "' + data.name + '"',
    adminEmail:admin.email, timestamp:now, details:data.category + (payload.isActive ? " · visible" : " · hidden"),
  });
  return {id:id.toString()};
}

export async function moveSponsor(idToken: string, input: unknown) {
  const admin = await requireAdminPermission(idToken, "SPONSOR_MANAGEMENT");
  const {id, direction} = sponsorMove.parse(input);
  const db = await getMongoDb();
  const sponsors = db.collection<Omit<ManagedSponsor,"id">>("sponsors");
  await db.client.withSession(session=>session.withTransaction(async()=>{
    const docs = await sponsors.find({}, { session, projection:{category:1,displayOrder:1} })
      .sort({displayOrder:1,_id:1}).toArray();
    const current = docs.find(d=>d._id.toString()===id);
    if (!current) throw new Error("Sponsor no longer exists.");
    const tier = sponsorTier(current.category || "");
    const group = docs.filter(d=>sponsorTier(d.category || "")===tier)
      .sort((a,b)=>(a.displayOrder??99)-(b.displayOrder??99)||a._id.toString().localeCompare(b._id.toString(),"en"));
    const from = group.indexOf(current);
    const to = from + (direction==="up" ? -1 : 1);
    if (!group[to]) throw new Error("Refresh the sponsor order and try again.");
    group.splice(from,1);
    group.splice(to,0,current);
    const now = new Date().toISOString();
    await sponsors.bulkWrite(group.map((record,i)=>({updateOne:{
      filter:{_id:record._id},update:{$set:{displayOrder:i+1,updatedAt:now}}
    }})), {session});
    await db.collection("auditLogs").insertOne({
      collection:"sponsors", documentId:id, action:"Reordered sponsor", adminEmail:admin.email,
      timestamp:now, details:tier+" · position "+(to+1),
    },{session});
  }));
  invalidatePublicDataCache();
  return {success:true};
}

export async function deleteSponsor(idToken: string, id: string) {
  const admin = await requireAdminPermission(idToken,'SPONSOR_MANAGEMENT');
  const db = await getMongoDb();
  sponsorId.parse(id);
  const sponsor = await db.collection('sponsors').findOne({ _id: new ObjectId(id) });
  if (!sponsor) throw new Error('Sponsor no longer exists.');
  const sponsorName = sponsor['name'] || id;
  await db.collection('sponsors').deleteOne({ _id: new ObjectId(id) });
  await db.collection('auditLogs').insertOne({
    collection: 'sponsors',
    documentId: id,
    action: `Deleted sponsor "${sponsorName}"`,
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Removed sponsor "${sponsorName}" from database`,
  });
  invalidatePublicDataCache();
  return { success: true };
}

export async function getResultsStatus(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();
  const doc = await db.collection('settings').findOne({ key: 'results' });
  return { stage: doc?.['stage'] || 'final', released: doc?.['released'] === true, updatedAt: (doc?.['updatedAt'] as string) || null };
}

export async function setResultsStatus(idToken: string, released: boolean, stage: "shortlist" | "final" = "final") {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();

  if (stage !== "shortlist" && stage !== "final") throw new Error("Unknown publication stage");
  const records = released ? await db.collection("applications")
    .find({ status: stage === "final" ? "ACCEPTED" : {$in:["SHORTLISTED","WAITLISTED","ACCEPTED"]} },
      {projection:{status:1,temporaryTeamName:1,"teamLeader.fullName":1,"teamLeader.collegeName":1,"members.fullName":1,assignedPartyName:1}})
    .sort({temporaryTeamName:1}).toArray() : [];
  if (released && !records.length) throw new Error("Select teams before publishing this list.");
  const publishedTeams = records.map(team => ({
    selection: stage === "final" ? "finalist" : team['status'] === "WAITLISTED" ? "waitlisted" : "shortlisted",
    id: team._id.toString(), teamName:team['temporaryTeamName'], collegeName:team['teamLeader']?.collegeName || "",
    leaderName: team['teamLeader']?.fullName || "",
    memberNames:[team['teamLeader']?.fullName,...(team['members'] || []).map((member:{fullName?:string})=>member.fullName)].filter(Boolean),
    assignedPartyName:stage === "final" ? team['assignedPartyName'] || null : null
  }));
  await db.collection('settings').updateOne(
    { key: 'results' },
    { $set: { key: 'results', released, stage, publishedTeams, updatedAt: now, updatedBy: admin.email } },
    { upsert: true },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: 'results',
    action: released ? `Published ${stage} results` : 'Results hidden from public',
    adminEmail: admin.email,
    timestamp: now,
  });

  invalidatePublicDataCache();
  return { success: true };
}

export async function getAdminUsers(idToken: string) {
  await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const docs = await db.collection('adminUsers').find({}).sort({ addedAt: -1 }).toArray();
  return docs.map((d) => ({
    id: d._id.toString(),
    email: d['email'] as string,
    role: ownerIdentity.matches(d['email']) ? 'SUPER_ADMIN' : 'ADMIN',
    status: d['status'] as string,
    addedBy: d['addedBy'] as string,
    addedAt: d['addedAt'] as string,
    lastLoginAt: (d['lastLoginAt'] as string) || null,
    _id: undefined,
  }));
}

export async function addAdminUser(idToken: string, email: string, role?: 'ADMIN' | 'SUPER_ADMIN') {
  const superAdmin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();

  const cleanEmail = email.trim().toLowerCase();
  
  const isOwner = ownerIdentity.matches(cleanEmail);
  if (role === 'SUPER_ADMIN' && !isOwner) throw new Error('The super admin role is reserved for the summit account.');
  const finalRole = isOwner ? 'SUPER_ADMIN' : 'ADMIN';

  const existing = await db.collection('adminUsers').findOne({ email: cleanEmail });

  if (existing) {
    await db.collection('adminUsers').updateOne(
      { email: cleanEmail },
      { $set: { status: 'ACTIVE', role: finalRole, updatedAt: new Date().toISOString(), addedBy: superAdmin.email } },
    );
    await db.collection('auditLogs').insertOne({
      collection: 'adminUsers',
      documentId: cleanEmail,
      action: `Updated admin "${cleanEmail}" (Role: ${finalRole})`,
      adminEmail: superAdmin.email,
      timestamp: new Date().toISOString(),
      details: `Re-activated / updated admin "${cleanEmail}" with role ${finalRole}`,
    });
    return { success: true, created: false };
  }

  await db.collection('adminUsers').insertOne({
    email: cleanEmail,
    role: finalRole,
    status: 'ACTIVE',
    addedBy: superAdmin.email,
    addedAt: new Date().toISOString(),
    firebaseUid: null,
    lastLoginAt: null,
  });

  await db.collection('auditLogs').insertOne({
    collection: 'adminUsers',
    documentId: cleanEmail,
    action: `Added new admin "${cleanEmail}" (Role: ${finalRole})`,
    adminEmail: superAdmin.email,
    timestamp: new Date().toISOString(),
    details: `Granted ${finalRole} role to ${cleanEmail}`,
  });

  return { success: true, created: true };
}

export async function removeAdminUser(idToken: string, email: string) {
  const superAdmin = await requireSuperAdminByToken(idToken);
  const cleanEmail = email.trim().toLowerCase();

  if (ownerIdentity.matches(cleanEmail)) {
    throw new Error('FORBIDDEN: Cannot remove the super admin account');
  }

  const db = await getMongoDb();
  await db.collection('adminUsers').updateOne(
    { email: cleanEmail },
    { $set: { status: 'INACTIVE', deactivatedBy: superAdmin.email, deactivatedAt: new Date().toISOString() } },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'adminUsers',
    documentId: cleanEmail,
    action: `Deactivated admin "${cleanEmail}"`,
    adminEmail: superAdmin.email,
    timestamp: new Date().toISOString(),
    details: `Revoked administrative privileges for ${cleanEmail}`,
  });

  return { success: true };
}

export async function getAuditLogs(idToken: string, limit = 500) {
  await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const docs = await db
    .collection('auditLogs')
    .find({})
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray();
  return docs.map((d) => ({ id: d._id.toString(), ...d, _id: undefined }));
}

export async function getStats(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();

  const [total, pending, accepted, shortlisted, waitlisted, declined, partiesWithTeam, totalSponsors] = await Promise.all([
    db.collection('applications').countDocuments(),
    db.collection('applications').countDocuments({ status: 'PENDING' }),
    db.collection('applications').countDocuments({ status: 'ACCEPTED' }),
    db.collection('applications').countDocuments({ status: 'SHORTLISTED' }),
    db.collection('applications').countDocuments({ status: 'WAITLISTED' }),
    db.collection('applications').countDocuments({ status: 'DECLINED' }),
    db.collection('parties').countDocuments({ assignedTeamId: { $ne: null } }),
    db.collection('sponsors').countDocuments({ isActive: true }),
  ]);

  return {
    total,
    pending,
    accepted,
    waitlisted,
    declined,
    shortlisted,
    partiesAllocated: partiesWithTeam,
    partiesRemaining: YDS_CONFIG.totalParties - partiesWithTeam,
    activeSponsors: totalSponsors,
  };
}

// ── Organisers ────────────────────────────────────────────────────────────────

export async function getOrganisers(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();
  const docs = await db.collection('organisers').find({}).sort({ displayOrder: 1 }).toArray();
  return docs.map((d) => ({ id: d._id.toString(), ...d, _id: undefined }));
}

export async function upsertOrganiser(
  idToken: string,
  data: {
    id?: string;
    name: string;
    designation: string;
    photoId?: string;
    displayOrder?: number;
    isActive?: boolean;
    committeeGroup?: string;
    linkedinUrl?: string;
  },
) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  const now = new Date().toISOString();
  if (data.committeeGroup !== undefined && !Object.hasOwn(committeeSections, data.committeeGroup)) throw Error("Choose a valid committee section.");
  const payload = {
    ...(data.committeeGroup !== undefined ? { committeeGroup: data.committeeGroup } : {}),
    name: data.name,
    designation: data.designation,
    ...(data.photoId !== undefined ? { photoId: data.photoId || null } : {}),
    displayOrder: data.displayOrder ?? 99,
    isActive: data.isActive !== false,
    linkedinUrl: data.linkedinUrl || null,
    updatedAt: now,
  };
  if (data.id) {
    await db.collection('organisers').updateOne({ _id: new ObjectId(data.id) }, { $set: payload });
    await db.collection('auditLogs').insertOne({
      collection: 'organisers',
      documentId: data.id,
      action: `Updated organiser "${data.name}"`,
      adminEmail: admin.email,
      timestamp: now,
      details: `Updated organiser "${data.name}" (${data.designation})`,
    });
    invalidatePublicDataCache();
    return { id: data.id };
  }
  const result = await db.collection('organisers').insertOne({ ...payload, createdAt: now });
  await db.collection('auditLogs').insertOne({
    collection: 'organisers',
    documentId: result.insertedId.toString(),
    action: `Added organiser "${data.name}"`,
    adminEmail: admin.email,
    timestamp: now,
    details: `Added new organiser "${data.name}" (${data.designation})`,
  });
  invalidatePublicDataCache();
  return { id: result.insertedId.toString() };
}

export async function deleteOrganiser(idToken: string, id: string) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  const organiser = await db.collection('organisers').findOne({ _id: new ObjectId(id) });
  const name = organiser?.['name'] || id;
  await db.collection('organisers').deleteOne({ _id: new ObjectId(id) });
  await db.collection('auditLogs').insertOne({
    collection: 'organisers',
    documentId: id,
    action: `Deleted organiser "${name}"`,
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Removed organiser "${name}" from database`,
  });
  invalidatePublicDataCache();
  return { success: true };
}

// ── Co-Organisers ─────────────────────────────────────────────────────────────

export async function getCoOrganisers(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();
  const docs = await db.collection('coOrganisers').find({}).sort({ displayOrder: 1 }).toArray();
  return docs.map((d) => ({ id: d._id.toString(), ...d, _id: undefined }));
}

export async function upsertCoOrganiser(
  idToken: string,
  data: {
    id?: string;
    name: string;
    designation: string;
    photoId?: string;
    displayOrder?: number;
    isActive?: boolean;
    committeeGroup?: string;
    linkedinUrl?: string;
  },
) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  const now = new Date().toISOString();
  if (data.committeeGroup !== undefined && !Object.hasOwn(committeeSections, data.committeeGroup)) throw Error("Choose a valid committee section.");
  const payload = {
    ...(data.committeeGroup !== undefined ? { committeeGroup: data.committeeGroup } : {}),
    name: data.name,
    designation: data.designation,
    ...(data.photoId !== undefined ? { photoId: data.photoId || null } : {}),
    displayOrder: data.displayOrder ?? 99,
    isActive: data.isActive !== false,
    linkedinUrl: data.linkedinUrl || null,
    updatedAt: now,
  };
  if (data.id) {
    await db.collection('coOrganisers').updateOne({ _id: new ObjectId(data.id) }, { $set: payload });
    await db.collection('auditLogs').insertOne({
      collection: 'coOrganisers',
      documentId: data.id,
      action: `Updated co-organiser "${data.name}"`,
      adminEmail: admin.email,
      timestamp: now,
      details: `Updated co-organiser "${data.name}" (${data.designation})`,
    });
    invalidatePublicDataCache();
    return { id: data.id };
  }
  const result = await db.collection('coOrganisers').insertOne({ ...payload, createdAt: now });
  await db.collection('auditLogs').insertOne({
    collection: 'coOrganisers',
    documentId: result.insertedId.toString(),
    action: `Added co-organiser "${data.name}"`,
    adminEmail: admin.email,
    timestamp: now,
    details: `Added new co-organiser "${data.name}" (${data.designation})`,
  });
  invalidatePublicDataCache();
  return { id: result.insertedId.toString() };
}

export async function deleteCoOrganiser(idToken: string, id: string) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  const coOrg = await db.collection('coOrganisers').findOne({ _id: new ObjectId(id) });
  const name = coOrg?.['name'] || id;
  await db.collection('coOrganisers').deleteOne({ _id: new ObjectId(id) });
  await db.collection('auditLogs').insertOne({
    collection: 'coOrganisers',
    documentId: id,
    action: `Deleted co-organiser "${name}"`,
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Removed co-organiser "${name}" from database`,
  });
  invalidatePublicDataCache();
  return { success: true };
}

// ── Developers ────────────────────────────────────────────────────────────────

export async function getDevelopers(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();
  const docs = await db.collection<{name:string; photoId?:string; githubUrl?:string; linkedinUrl?:string; displayOrder:number}>('developers').find({}).sort({ displayOrder: 1 }).toArray();
  return docs.map((d) => ({ id: d._id.toString(), ...d, _id: undefined }));
}

export async function upsertDeveloper(
  idToken: string,
  data: {
    id: string;
    photoId?: string;
    githubUrl?: string;
    linkedinUrl?: string;
  },
) {
  const admin = await requireAdminPermission(idToken,'WEBSITE_MANAGEMENT');
  const db = await getMongoDb();
  await db.collection('developers').updateOne(
    { _id: new ObjectId(data.id) },
    { $set: { ...(data.photoId ? {photoId:data.photoId} : {}), githubUrl: data.githubUrl || null, linkedinUrl: data.linkedinUrl || null, updatedAt: new Date().toISOString() } },
  );
  await db.collection('auditLogs').insertOne({
    collection: 'developers',
    documentId: data.id,
    action: `Updated developer profile (ID: ${data.id})`,
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Updated developer links: GitHub: ${data.githubUrl || 'None'}, LinkedIn: ${data.linkedinUrl || 'None'}`,
  });
  invalidatePublicDataCache();
  return { success: true };
}

// ── DB Stats & Storage Monitoring ─────────────────────────────────────────────

export async function getDbStats(idToken: string) {
  await requireAdminByToken(idToken);
  const db = await getMongoDb();
  try {
    const stats = await db.command({ dbStats: 1 });
    const mb = (bytes: number) => Number((bytes / (1024 * 1024)).toFixed(2));
    const dataSize = mb(stats['dataSize']);
    const storageSize = mb(stats['storageSize']);
    const indexSize = mb(stats['indexSize']);
    const totalMB = mb(stats['totalSize'] ?? stats['storageSize'] + stats['indexSize']);
    const freeTierLimitMB = 512;
    const usedPct = Number((totalMB / freeTierLimitMB * 100).toFixed(2));
    const level = usedPct < 70 ? 'normal' : usedPct < 90 ? 'warning' : 'critical';
    return { dataSize, storageSize, indexSize, totalMB, freeTierLimitMB, usedPct, level };
  } catch {
    throw new Error('Storage metrics are unavailable. Check the MongoDB connection and database statistics permission.');
  }
}

// ── Data Export ───────────────────────────────────────────────────────────────

export async function exportAllData(idToken: string) {
  await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();

  const serialize = (docs: any[]) =>
    docs.map((d) => ({ ...d, _id: d._id?.toString(), id: d._id?.toString() }));

  const [applications, parties, sponsors, organisers, coOrganisers, developers, adminUsers, auditLogs] =
    await Promise.all([
      db.collection('applications').find({}).toArray(),
      db.collection('parties').find({}).toArray(),
      db.collection('sponsors').find({}).toArray(),
      db.collection('organisers').find({}).toArray(),
      db.collection('coOrganisers').find({}).toArray(),
      db.collection('developers').find({}).toArray(),
      db.collection('adminUsers').find({}).toArray(),
      db.collection('auditLogs').find({}).sort({ timestamp: -1 }).limit(2000).toArray(),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    applications: serialize(applications),
    parties: serialize(parties),
    sponsors: serialize(sponsors),
    organisers: serialize(organisers),
    coOrganisers: serialize(coOrganisers),
    developers: serialize(developers),
    adminUsers: serialize(adminUsers).map((u) => ({ ...u, firebaseUid: '[REDACTED]' })),
    auditLogs: serialize(auditLogs),
  };
}

// ── Master Compendium & Application Export System ─────────────────────────────

export interface CompendiumOptions {
  statusFilter?: string; // 'ALL' | 'ACCEPTED' | 'SHORTLISTED' | 'WAITLISTED' | 'DECLINED' | 'PENDING'
  collegeFilter?: string;
  dateRange?: string; // 'ALL' | 'TODAY' | '7DAYS' | '30DAYS' | 'CUSTOM'
  customDateFrom?: string;
  customDateTo?: string;
  searchQuery?: string;
  sortBy?: 'submittedAt' | 'teamName' | 'leaderName' | 'college' | 'status';
  sortOrder?: 1 | -1;
  page?: number;
  pageSize?: number;
}

function buildCompendiumQuery(options: CompendiumOptions) {
  const filter: Record<string, unknown> = {};

  if (options.statusFilter && options.statusFilter !== 'ALL') {
    filter['status'] = options.statusFilter;
  }

  if (options.collegeFilter && options.collegeFilter !== 'ALL') {
    filter['teamLeader.collegeName'] = options.collegeFilter;
  }

  const now = new Date();
  if (options.dateRange === 'TODAY') {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    filter['submittedAt'] = { $gte: startOfToday };
  } else if (options.dateRange === '7DAYS') {
    const past7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    filter['submittedAt'] = { $gte: past7 };
  } else if (options.dateRange === '30DAYS') {
    const past30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    filter['submittedAt'] = { $gte: past30 };
  } else if (options.dateRange === 'CUSTOM') {
    const dateCond: Record<string, string> = {};
    if (options.customDateFrom) {
      dateCond['$gte'] = options.customDateFrom.includes('T')
        ? options.customDateFrom
        : `${options.customDateFrom}T00:00:00.000Z`;
    }
    if (options.customDateTo) {
      dateCond['$lte'] = options.customDateTo.includes('T')
        ? options.customDateTo
        : `${options.customDateTo}T23:59:59.999Z`;
    }
    if (Object.keys(dateCond).length > 0) {
      filter['submittedAt'] = dateCond;
    }
  }

  if (options.searchQuery && options.searchQuery.trim()) {
    const q = options.searchQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter['$or'] = [
      { applicationId: regex },
      { temporaryTeamName: regex },
      { 'teamLeader.fullName': regex },
      { 'teamLeader.email': regex },
      { 'teamLeader.collegeName': regex },
      { 'teamLeader.contactNumber': regex },
      { 'members.fullName': regex },
      { 'members.email': regex },
      { 'members.contactNumber': regex },
    ];
  }

  return filter;
}

function mapToCompendiumTeam(doc: any, index: number) {
  const leader = doc.teamLeader || {};
  const rawMembers = Array.isArray(doc.members) ? doc.members : [];

  const member1 = {
    memberNumber: 1,
    isLeader: true,
    fullName: leader.fullName || 'N/A',
    email: leader.email || 'N/A',
    contactNumber: leader.contactNumber || 'N/A',
    college: leader.collegeName || 'N/A',
    yearOfStudy: leader.yearOfStudy || '',
    courseBranch: leader.courseBranch || '',
  };

  const otherMembers = rawMembers.slice(0, 4).map((m: any, idx: number) => ({
    memberNumber: idx + 2,
    isLeader: false,
    fullName: m?.fullName || 'N/A',
    email: m?.email || 'N/A',
    contactNumber: m?.contactNumber || 'N/A',
    college: m?.college || leader.collegeName || 'N/A',
    yearOfStudy: m?.yearOfStudy || '',
    courseBranch: m?.courseBranch || '',
  }));

  while (otherMembers.length < 4) {
    otherMembers.push({
      memberNumber: otherMembers.length + 2,
      isLeader: false,
      fullName: 'N/A',
      email: 'N/A',
      contactNumber: 'N/A',
      college: leader.collegeName || 'N/A',
      yearOfStudy: '',
      courseBranch: '',
    });
  }

  const allMembers = [member1, ...otherMembers];

  const isIncomplete =
    !leader.fullName ||
    !leader.email ||
    !leader.contactNumber ||
    rawMembers.length < 4 ||
    rawMembers.some((m: any) => !m?.fullName || !m?.contactNumber);

  const displayStatusMap: Record<string, string> = {
    ACCEPTED: 'SELECTED',
    WAITLISTED: 'WAITLISTED',
    DECLINED: 'NOT SELECTED',
    PENDING: 'PENDING',
  };

  return {
    sNo: index + 1,
    id: doc._id.toString(),
    applicationId: doc.applicationId || 'N/A',
    teamName: doc.temporaryTeamName || 'Unnamed Team',
    teamLeader: {
      fullName: leader.fullName || 'N/A',
      email: leader.email || 'N/A',
      contactNumber: leader.contactNumber || 'N/A',
      collegeName: leader.collegeName || 'N/A',
    },
    college: leader.collegeName || 'N/A',
    members: allMembers,
    totalMembers: 1 + rawMembers.length,
    status: doc.status || 'PENDING',
    displayStatus: displayStatusMap[doc.status] || 'PENDING',
    assignedPartyName: doc.assignedPartyName || null,
    submittedAt: doc.submittedAt || '',
    isIncomplete,
  };
}

export async function getCompendium(idToken: string, options: CompendiumOptions = {}) {
  await requireAdminPermission(idToken,'PARLIAMENTARY_REPORTS');
  const db = await getMongoDb();

  const filter = buildCompendiumQuery(options);
  const { page = 1, pageSize = 50, sortBy = 'submittedAt', sortOrder = -1 } = options;

  let sortStage: Record<string, 1 | -1> = { submittedAt: -1 };
  if (sortBy === 'teamName') sortStage = { temporaryTeamName: sortOrder };
  else if (sortBy === 'leaderName') sortStage = { 'teamLeader.fullName': sortOrder };
  else if (sortBy === 'college') sortStage = { 'teamLeader.collegeName': sortOrder };
  else if (sortBy === 'status') sortStage = { status: sortOrder };
  else if (sortBy === 'submittedAt') sortStage = { submittedAt: sortOrder };

  const projection = {
    _id: 1,
    applicationId: 1,
    temporaryTeamName: 1,
    teamLeader: 1,
    members: 1,
    status: 1,
    assignedPartyName: 1,
    submittedAt: 1,
  };

  const skip = (page - 1) * pageSize;

  const [
    totalApplications,
    selectedTeams,
    waitlistedTeams,
    notSelectedTeams,
    pendingTeams,
    participantStats,
    distinctColleges,
    filteredCount,
    docs,
  ] = await Promise.all([
    db.collection('applications').countDocuments({}),
    db.collection('applications').countDocuments({ status: 'ACCEPTED' }),
    db.collection('applications').countDocuments({ status: 'WAITLISTED' }),
    db.collection('applications').countDocuments({ status: 'DECLINED' }),
    db.collection('applications').countDocuments({ status: 'PENDING' }),
    db.collection('applications').aggregate([
      {
        $project: {
          leaderCount: { $cond: [{ $ifNull: ['$teamLeader.fullName', false] }, 1, 0] },
          membersCount: { $size: { $ifNull: ['$members', []] } },
        },
      },
      {
        $group: {
          _id: null,
          totalParticipants: { $sum: { $add: ['$leaderCount', '$membersCount'] } },
          incompleteCount: {
            $sum: {
              $cond: [
                { $or: [{ $eq: ['$leaderCount', 0] }, { $lt: ['$membersCount', 4] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]).toArray(),
    db.collection('applications').distinct('teamLeader.collegeName'),
    db.collection('applications').countDocuments(filter),
    db.collection('applications')
      .find(filter, { projection })
      .sort(sortStage)
      .skip(skip)
      .limit(pageSize)
      .toArray(),
  ]);

  const statsDoc = participantStats[0] || { totalParticipants: 0, incompleteCount: 0 };
  const colleges = (distinctColleges as string[])
    .filter((c) => Boolean(c && typeof c === 'string' && c.trim()))
    .sort();

  const teams = docs.map((doc, idx) => mapToCompendiumTeam(doc, skip + idx));

  return {
    summary: {
      totalApplications,
      totalTeamsRegistered: totalApplications,
      selectedTeams,
      waitlistedTeams,
      notSelectedTeams,
      pendingTeams,
      totalParticipants: statsDoc['totalParticipants'],
      incompleteCount: statsDoc['incompleteCount'],
    },
    colleges,
    teams,
    totalCount: filteredCount,
    page,
    pageSize,
    totalPages: Math.ceil(filteredCount / pageSize) || 1,
  };
}

export async function exportCompendium(
  idToken: string,
  options: {
    statusFilter?: string;
    collegeFilter?: string;
    dateRange?: string;
    customDateFrom?: string;
    customDateTo?: string;
    searchQuery?: string;
    format: 'CSV' | 'PDF';
    includePartyAllocation?: boolean;
  },
) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();

  const filter = buildCompendiumQuery(options);

  const projection = {
    _id: 1,
    applicationId: 1,
    temporaryTeamName: 1,
    teamLeader: 1,
    members: 1,
    status: 1,
    assignedPartyName: 1,
    submittedAt: 1,
  };

  const docs = await db
    .collection('applications')
    .find(filter, { projection })
    .sort({ submittedAt: -1 })
    .toArray();

  const teams = docs.map((doc, idx) => mapToCompendiumTeam(doc, idx));

  const selectedTeams = teams.filter((t) => t.status === 'ACCEPTED').length;
  const waitlistedTeams = teams.filter((t) => t.status === 'WAITLISTED').length;
  const notSelectedTeams = teams.filter((t) => t.status === 'DECLINED').length;
  const pendingTeams = teams.filter((t) => t.status === 'PENDING').length;
  const totalParticipants = teams.reduce((acc, t) => acc + t.totalMembers, 0);

  await db.collection('auditLogs').insertOne({
    collection: 'applications',
    action: 'MASTER_COMPENDIUM_EXPORT',
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Exported ${teams.length} records in ${options.format} format (Filter: ${options.statusFilter || 'ALL'})`,
    format: options.format,
    recordCount: teams.length,
    statusFilter: options.statusFilter || 'ALL',
  });

  return {
    exportedAt: new Date().toISOString(),
    format: options.format,
    recordCount: teams.length,
    includePartyAllocation: Boolean(options.includePartyAllocation),
    statusFilter: options.statusFilter || 'ALL',
    summary: {
      totalApplications: teams.length,
      selectedTeams,
      waitlistedTeams,
      notSelectedTeams,
      pendingTeams,
      totalParticipants,
    },
    teams,
  };
}

// ── Clear All Applications (Super Admin only) ─────────────────────────────────
export async function clearAllApplications(idToken: string): Promise<{ deletedCount: number }> {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const result = await db.collection('applications').deleteMany({});
  await db.collection('auditLogs').insertOne({
    collection: 'applications',
    action: 'CLEAR_ALL_APPLICATIONS',
    adminEmail: admin.email,
    timestamp: new Date().toISOString(),
    details: `Deleted all ${result.deletedCount} application documents from the database.`,
  });
  return { deletedCount: result.deletedCount ?? 0 };
}

export async function deleteApplicationResponse(idToken: string, id: string) {
  const admin = await requireSuperAdminByToken(idToken);
  if (!ObjectId.isValid(id)) throw new Error('Invalid application reference.');
  const db = await getMongoDb();
  return db.client.withSession(session => session.withTransaction(async () => {
    const deleted = await db.collection('applications').findOneAndDelete(
      { _id: new ObjectId(id), status: { $in: ['PENDING','DECLINED'] }, assignedPartyId: null },
      {session, projection:{applicationId:1}}
    );
    if (!deleted) throw new Error('Only pending or declined responses without a party allocation can be removed individually.');
    await db.collection('auditLogs').insertOne({collection:'applications', documentId:id, action:'DELETE_APPLICATION',
      adminEmail:admin.email, timestamp:new Date().toISOString(), details:'Removed response '+deleted['applicationId']}, {session});
    return {success:true};
  }));
}
