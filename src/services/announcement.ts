import { defaultEvent, eventRange, officialEventSchema, type OfficialEvent } from '@/config/official-event';
import { ObjectId, type Db } from 'mongodb';
import { YDS_CONFIG } from '@/config/yds';
import { isRegistrationOpen } from '@/config/event';
import { getMongoDb } from './mongo-client';
import { requireAdminByToken, requireSuperAdminByToken } from './auth';
import { invalidatePublicDataCache } from './public';

// ── Types ─────────────────────────────────────────────────────────────────────

export type EventStatus =
  | 'SCHEDULED'
  | 'POSTPONED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'CANCELLED'
  | 'COMPLETED';

export type FreshRegistrationStatus = 'NOT_OPEN' | 'OPEN' | 'CLOSED';

export interface AnnouncementRecord {
  officialInfo?: OfficialEvent;
  draftSettings?: Pick<AnnouncementRecord, 'eventStatus' | 'freshRegistrationStatus' |
    'registrationDeadlineOverride' | 'revisedDates' | 'revisedVenue'>;
  eventStatus: EventStatus;
  freshRegistrationStatus: FreshRegistrationStatus;
  registrationDeadlineOverride: string | null; // ISO string or null
  revisedDates: string | null;
  revisedVenue: string | null;
  draft: {
    title: string;
    bannerMessage: string;
    fullBody: string;
    reason: string;
  };
  published: {
    title: string;
    bannerMessage: string;
    fullBody: string;
    reason: string;
    publishedAt: string | null;
    publishedBy: string | null;
  } | null;
  isVisible: boolean;
  updatedBy: string | null;
  updatedAt: string | null;
}

const ANNOUNCEMENT_KEY = 'event_announcement';

// ── Default record seeded on first access ────────────────────────────────────
const confirmedNotice = {
  title: 'Summit dates confirmed',
  bannerMessage: `The summit runs ${YDS_CONFIG.datesShort}. Registration closes on ${YDS_CONFIG.registrationDeadline}.`,
  fullBody: `Results will be announced on ${YDS_CONFIG.resultsDate}. The summit takes place at ${YDS_CONFIG.venue}.`,
  reason: '',
};
const DEFAULT_ANNOUNCEMENT: AnnouncementRecord = {
  eventStatus:'SCHEDULED', freshRegistrationStatus:'OPEN',
  registrationDeadlineOverride:null, revisedDates:null, revisedVenue:null,
  draft:confirmedNotice, published:{...confirmedNotice,publishedAt:new Date().toISOString(),publishedBy:'system'},
  isVisible:true,updatedBy:'system',updatedAt:new Date().toISOString(),
};

// ── Internal helpers ──────────────────────────────────────────────────────────

async function currentAnnouncement(db: Db) {
  return db.collection('settings').findOne({key:ANNOUNCEMENT_KEY}, {sort:{updatedAt:-1,_id:-1}});
}

async function announcementTarget(db: Db) {
  const record = await currentAnnouncement(db);
  return {_id: record?._id ?? new ObjectId('000000000000000000000001'), key: ANNOUNCEMENT_KEY};
}

async function getAnnouncementDoc(): Promise<AnnouncementRecord> {
  const db = await getMongoDb();
  const doc = await currentAnnouncement(db);
  const d = doc ?? DEFAULT_ANNOUNCEMENT;
  const info = officialEventSchema.safeParse(doc?.['officialInfo']);
  const draftObj = (d['draft'] as any) || {};
  const pubObj = (d['published'] as any) || null;

  return {
    ...(doc?.['draftSettings'] ? {draftSettings: doc['draftSettings']} : {}),
    officialInfo:info.success ? info.data : defaultEvent,
    eventStatus: (d['eventStatus'] as any) || DEFAULT_ANNOUNCEMENT.eventStatus,
    freshRegistrationStatus: (d['freshRegistrationStatus'] as any) || DEFAULT_ANNOUNCEMENT.freshRegistrationStatus,
    registrationDeadlineOverride: (d['registrationDeadlineOverride'] as any) ?? null,
    revisedDates: (d['revisedDates'] as any) ?? null,
    revisedVenue: (d['revisedVenue'] as any) ?? null,
    draft: {
      title: draftObj['title'] ?? DEFAULT_ANNOUNCEMENT.draft.title,
      bannerMessage: draftObj['bannerMessage'] ?? DEFAULT_ANNOUNCEMENT.draft.bannerMessage,
      fullBody: draftObj['fullBody'] ?? DEFAULT_ANNOUNCEMENT.draft.fullBody,
      reason: draftObj['reason'] ?? DEFAULT_ANNOUNCEMENT.draft.reason,
    },
    published: pubObj
      ? {
          title: pubObj['title'] ?? DEFAULT_ANNOUNCEMENT.draft.title,
          bannerMessage: pubObj['bannerMessage'] ?? DEFAULT_ANNOUNCEMENT.draft.bannerMessage,
          fullBody: pubObj['fullBody'] ?? DEFAULT_ANNOUNCEMENT.draft.fullBody,
          reason: pubObj['reason'] ?? DEFAULT_ANNOUNCEMENT.draft.reason,
          publishedAt: (pubObj['publishedAt'] as string) || null,
          publishedBy: (pubObj['publishedBy'] as string) || null,
        }
      : null,
    isVisible: d['isVisible'] !== false,
    updatedBy: (d['updatedBy'] as string) || null,
    updatedAt: (d['updatedAt'] as string) || null,
  };
}

// ── Public read (no auth required) ───────────────────────────────────────────

/**
 * Returns only the fields needed by the public homepage.
 * Never exposes admin-only or applicant data.
 */
export async function getPublicAnnouncement() {
  const rec = await getAnnouncementDoc();

  return {
    officialInfo:rec.officialInfo ?? defaultEvent,
    eventStatus: rec.eventStatus,
    freshRegistrationStatus: rec.freshRegistrationStatus,
    registrationDeadlineOverride: rec.registrationDeadlineOverride,
    revisedDates: rec.revisedDates,
    revisedVenue: rec.revisedVenue,
    isVisible: rec.isVisible,
    announcement: rec.isVisible && rec.published
      ? {
          title: rec.published.title,
          bannerMessage: rec.published.bannerMessage,
          fullBody: rec.published.fullBody,
          reason: rec.published.reason,
          publishedAt: rec.published.publishedAt,
        }
      : null,
  };
}

// ── Admin reads ───────────────────────────────────────────────────────────────

export async function getAnnouncementAdmin(idToken: string) {
  await requireAdminByToken(idToken);
  return getAnnouncementDoc();
}

// ── Admin writes ──────────────────────────────────────────────────────────────

export async function saveDraftAnnouncement(
  idToken: string,
  draft: {
    title: string;
    bannerMessage: string;
    fullBody: string;
    reason: string;
    eventStatus: EventStatus;
    freshRegistrationStatus: FreshRegistrationStatus;
    registrationDeadlineOverride?: string | null;
    revisedDates?: string | null;
    revisedVenue?: string | null;
  },
) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();

  await db.collection('settings').updateOne(
    await announcementTarget(db),
    {
      $set: {
        key: ANNOUNCEMENT_KEY,
        'draft.title': draft.title,
        'draft.bannerMessage': draft.bannerMessage,
        'draft.fullBody': draft.fullBody,
        'draft.reason': draft.reason,
        draftSettings: {
          eventStatus: draft.eventStatus,
          freshRegistrationStatus: draft.freshRegistrationStatus,
          registrationDeadlineOverride: draft.registrationDeadlineOverride ?? null,
          revisedDates: draft.revisedDates ?? null,
          revisedVenue: draft.revisedVenue ?? null,
        },
        updatedBy: admin.email,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: ANNOUNCEMENT_KEY,
    action: 'ANNOUNCEMENT_DRAFT_SAVED',
    adminEmail: admin.email,
    timestamp: now,
    details: `Draft saved. Status: ${draft.eventStatus}, Registration: ${draft.freshRegistrationStatus}`,
  });

  // Invalidate public cache so the next public fetch is fresh
  invalidatePublicDataCache();
  return { success: true };
}

export async function publishAnnouncement(
  idToken: string,
  draft: {
    title: string;
    bannerMessage: string;
    fullBody: string;
    reason: string;
    eventStatus: EventStatus;
    freshRegistrationStatus: FreshRegistrationStatus;
    registrationDeadlineOverride?: string | null;
    revisedDates?: string | null;
    revisedVenue?: string | null;
  },
) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();

  const freshStatus = draft.eventStatus === 'COMPLETED' ? 'CLOSED' : draft.freshRegistrationStatus;
  const publishedRecord = {
    title: draft.title,
    bannerMessage: draft.bannerMessage,
    fullBody: draft.fullBody,
    reason: draft.reason,
    publishedAt: now,
    publishedBy: admin.email,
  };

  await db.collection('settings').updateOne(
    await announcementTarget(db),
    {
      $set: {
        key: ANNOUNCEMENT_KEY,
        'draft.title': draft.title,
        'draft.bannerMessage': draft.bannerMessage,
        'draft.fullBody': draft.fullBody,
        'draft.reason': draft.reason,
        published: publishedRecord,
        eventStatus: draft.eventStatus,
        freshRegistrationStatus: freshStatus,
        registrationDeadlineOverride: draft.registrationDeadlineOverride ?? null,
        revisedDates: draft.revisedDates ?? null,
        revisedVenue: draft.revisedVenue ?? null,
        isVisible: true,
        updatedBy: admin.email,
        updatedAt: now,
      },
      $unset: { draftSettings: '' },
    },
    { upsert: true },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: ANNOUNCEMENT_KEY,
    action: 'ANNOUNCEMENT_PUBLISHED',
    adminEmail: admin.email,
    timestamp: now,
    details: `Announcement published. Status: ${draft.eventStatus}, Registration: ${freshStatus}, Title: "${draft.title}"`,
  });

  invalidatePublicDataCache();
  return { success: true, publishedAt: now };
}

export async function hideAnnouncement(idToken: string) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();

  await db.collection('settings').updateOne(
    await announcementTarget(db),
    { $set: { isVisible: false, updatedBy: admin.email, updatedAt: now } },
    { upsert: true },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: ANNOUNCEMENT_KEY,
    action: 'ANNOUNCEMENT_HIDDEN',
    adminEmail: admin.email,
    timestamp: now,
    details: 'Public announcement hidden by administrator.',
  });

  invalidatePublicDataCache();
  return { success: true };
}

export async function showAnnouncement(idToken: string) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();

  await db.collection('settings').updateOne(
    await announcementTarget(db),
    { $set: { isVisible: true, updatedBy: admin.email, updatedAt: now } },
    { upsert: true },
  );

  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: ANNOUNCEMENT_KEY,
    action: 'ANNOUNCEMENT_SHOWN',
    adminEmail: admin.email,
    timestamp: now,
    details: 'Public announcement made visible by administrator.',
  });

  invalidatePublicDataCache();
  return { success: true };
}

// ── Registration status enforcement (server-side) ─────────────────────────────

/**
 * Checks whether registration is currently open according to the persisted
 * announcement settings. Throws if registration is not open.
 */
export async function enforceRegistrationOpen() {
  const rec = await getAnnouncementDoc();

  if (rec.freshRegistrationStatus !== 'OPEN') {
    if (rec.freshRegistrationStatus === 'NOT_OPEN') {
      throw new Error(
        'REGISTRATION_NOT_OPEN: Fresh registrations have not yet opened. Please check the official website for updates.',
      );
    }
    throw new Error(
      'REGISTRATION_CLOSED: The registration period is currently closed.',
    );
  }

  if (!isRegistrationOpen(rec)) {
    throw new Error('REGISTRATION_CLOSED: The registration period has ended or is awaiting confirmation.');
  }
}

/**
 * Direct toggle to immediately allow or stop accepting registrations from the admin panel.
 * Updates database, writes audit log, and invalidates public cache.
 */
export async function quickToggleRegistration(idToken: string, allow: boolean) {
  const admin = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();

  const newFreshStatus: FreshRegistrationStatus = allow ? 'OPEN' : 'CLOSED';
  const newEventStatus: EventStatus = allow ? 'REGISTRATION_OPEN' : 'REGISTRATION_CLOSED';

  const existing = await currentAnnouncement(db);
  const target = { key: ANNOUNCEMENT_KEY, _id: existing?._id ?? new ObjectId('000000000000000000000001') };
  // A stale tab must never reopen an event completed in another tab.
  const updated = await db.collection('settings').updateOne(
    { ...target, eventStatus: { $nin: ['COMPLETED', 'CANCELLED', 'POSTPONED'] } },
    {
      $set: {
        freshRegistrationStatus: newFreshStatus,
        eventStatus: newEventStatus,
        updatedBy: admin.email,
        updatedAt: now,
      },
      $unset: { draftSettings: '' },
    },
    { upsert: !existing },
  );
  if (!updated.matchedCount && !updated.upsertedCount) {
    throw new Error('Review the current event status before changing registrations.');
  }

  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: ANNOUNCEMENT_KEY,
    action: allow ? 'REGISTRATION_OPENED' : 'REGISTRATION_STOPPED',
    adminEmail: admin.email,
    timestamp: now,
    details: allow
      ? 'Registrations opened by administrator.'
      : 'Registrations stopped by administrator. Public Register buttons now open the official notice.',
  });

  invalidatePublicDataCache();
  return { success: true, freshRegistrationStatus: newFreshStatus, eventStatus: newEventStatus };
}


export async function completeEvent(idToken: string) {
  const actor = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();
  await db.collection('settings').updateOne(await announcementTarget(db), {
    $set: {
      eventStatus: 'COMPLETED', freshRegistrationStatus: 'CLOSED',
      isVisible: false, updatedBy: actor.email, updatedAt: now,
    },
    $unset: { draftSettings: '' },
  }, { upsert: true });
  invalidatePublicDataCache();
  await db.collection('auditLogs').insertOne({
    collection: 'settings', documentId: ANNOUNCEMENT_KEY, action: 'EVENT_COMPLETED',
    adminEmail: actor.email, timestamp: now,
    details: 'Summit marked complete. Registration closed. Previous announcement hidden.',
  });
  return { success: true };
}

export async function reopenEvent(idToken: string) {
  const actor = await requireSuperAdminByToken(idToken);
  const db = await getMongoDb();
  const now = new Date().toISOString();
  await db.collection('settings').updateOne(await announcementTarget(db), {
    $set: {
      eventStatus: 'SCHEDULED',
      freshRegistrationStatus: 'CLOSED',
      isVisible: false,
      updatedBy: actor.email,
      updatedAt: now,
    },
    $unset: { draftSettings: '' },
  }, { upsert: true });
  invalidatePublicDataCache();
  await db.collection('auditLogs').insertOne({
    collection: 'settings',
    documentId: ANNOUNCEMENT_KEY,
    action: 'EVENT_REOPENED',
    adminEmail: actor.email,
    timestamp: now,
    details: 'Summit reverted from COMPLETED back to SCHEDULED. Registration remains closed until reopened.',
  });
  return { success: true };
}

export async function saveOfficialEvent(idToken:string,input:OfficialEvent) {
  const actor=await requireSuperAdminByToken(idToken);
  const info=officialEventSchema.parse(input);
  const db=await getMongoDb();
  const now=new Date().toISOString();
  const target=await announcementTarget(db);
  await db.collection('settings').updateOne(target,{$unset:{draftSettings:""},$set:{
    officialInfo:info,revisedVenue:info.venue,revisedDates:eventRange(info),registrationDeadlineOverride:info.deadline,
    updatedAt:now,updatedBy:actor.email
  }},{upsert:true});
  await db.collection('auditLogs').insertOne({collection:'settings',documentId:ANNOUNCEMENT_KEY,action:'OFFICIAL_EVENT_UPDATED',adminEmail:actor.email,timestamp:now});
  invalidatePublicDataCache();
  return {success:true};
}
