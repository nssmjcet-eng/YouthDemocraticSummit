import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { registrationSchema } from "../config/registration";
import { submitRegistration } from "../services/public";
import { clearMemoryRateLimits, enforceRateLimit } from "../services/rate-limit";
import {
  completeEvent,
  enforceRegistrationOpen,
  getAnnouncementAdmin,
  getPublicAnnouncement,
  quickToggleRegistration,
  saveDraftAnnouncement,
  saveOfficialEvent,
} from "../services/announcement";

function application(n: number) {
  const person = (i: number) => ({
    fullName: "Rehearsal Delegate " + n + " Seat " + i,
    email: "seat" + i + "team" + n + "@example.invalid",
    contactNumber: String(7600000000 + n * 10 + i),
  });
  return registrationSchema.parse({
    temporaryTeamName: "Test team " + n,
    requestId: randomUUID(),
    applicationEmail: "team" + n + "@example.invalid",
    teamLeader: { ...person(0), collegeName: "QA College", yearOfStudy: "3rd Year" },
    members: [1, 2, 3, 4].map(person),
    experience: { hasNssMjcetMun: false, strongestAreas: ["Public Speaking"] },
    politicalAgenda: "A test agenda for this simulated parliament. ".repeat(6),
    declarations: { teamDeclaration: true, teamLeaderConfirmation: true },
  });
}

export async function rehearseIntake(db: Db, owner: string, staff: string) {
  assert.match(db.databaseName, /^yds_integration_\d+$/);
  const first = application(1);
  const receipt = await submitRegistration(first);
  assert.deepEqual(await submitRegistration(first), receipt);
  await assert.rejects(submitRegistration(application(1)), /DUPLICATE/);
  const people = [first.teamLeader, ...first.members];
  for (const [index, person] of people.entries()) {
    const next = application(10 + index);
    const target = index === 4 ? next.teamLeader : next.members[(index + 1) % 4]!;
    target.fullName = person.fullName.toUpperCase().replaceAll(" ", "   ");
    await assert.rejects(submitRegistration(next), /DUPLICATE/);
  }
  const repeated = application(22);
  repeated.members[2]!.fullName = repeated.members[3]!.fullName;
  await assert.rejects(submitRegistration(repeated), /DUPLICATE/);
  const byEmail = application(23);
  byEmail.members[0]!.email = first.members[2]!.email;
  await assert.rejects(submitRegistration(byEmail), /DUPLICATE/);
  const byPhone = application(24);
  byPhone.members[0]!.contactNumber = "+91 " + first.members[2]!.contactNumber;
  await assert.rejects(submitRegistration(byPhone), /DUPLICATE/);
  const legacy = application(25);
  await db.collection("applications").insertOne(legacy);
  const other = application(26);
  other.members[3]!.fullName = legacy.members[1]!.fullName;
  await assert.rejects(submitRegistration(other), /DUPLICATE/);
  const a = application(30),
    b = application(31);
  a.members[2]!.fullName = b.members[0]!.fullName;
  const pair = await Promise.allSettled([submitRegistration(a), submitRegistration(b)]);
  assert.equal(pair.filter((result) => result.status === "fulfilled").length, 1);
  const rejected = pair.find((result) => result.status === "rejected");
  assert.ok(rejected && /DUPLICATE/.test(String(rejected.reason)));
  console.log(
    "R03 PASS - all five positions name-only, phone, email, retry, legacy, roster and concurrent collision",
  );

  const started = performance.now();
  const ten = await Promise.all(
    Array.from({ length: 10 }, (_, i) => submitRegistration(application(50 + i), "192.0.2.1")),
  );
  assert.equal(new Set(ten.map((x) => x.applicationId)).size, 10);
  console.log(
    "R04 PASS - ten simultaneous distinct teams on one network in",
    Math.round(performance.now() - started),
    "ms",
  );

  const limits = db.collection("rateLimits");
  const key = "test-window";
  await limits.insertOne({ key, count: 42, expiresAt: new Date(Date.now() - 10) });
  const check = () => enforceRateLimit({ db, key, maxRequests: 2, windowMs: 60_000 });
  for (const expected of [true, true, false]) {
    clearMemoryRateLimits();
    assert.equal((await check()).allowed, expected);
  }
  for (let i = 0; i < 9; i++) {
    clearMemoryRateLimits();
    assert.deepEqual(await submitRegistration(first, "192.0.2.1"), receipt);
  }
  clearMemoryRateLimits();
  await assert.rejects(submitRegistration(first), /RATE_LIMITED/);
  // Simulate the shared network reaching the cap across independent workers.
  await limits.updateOne({ key: /^registration-ip:/ }, { $set: { count: 60 } });
  clearMemoryRateLimits();
  await assert.rejects(submitRegistration(application(80), "192.0.2.1"), /RATE_LIMITED/);
  console.log(
    "R05 PASS - expired database bucket reset, cross-worker email and shared network rate limits",
  );

  const active = await getPublicAnnouncement();
  const draft = {
    title: "Draft",
    bannerMessage: "Hidden",
    fullBody: "Private",
    reason: "",
    eventStatus: "COMPLETED" as const,
    freshRegistrationStatus: "CLOSED" as const,
  };
  await assert.rejects(saveDraftAnnouncement(staff, draft), /FORBIDDEN/);
  await saveDraftAnnouncement(owner, draft);
  assert.deepEqual(await getPublicAnnouncement(), active);
  assert.equal((await getAnnouncementAdmin(owner)).draftSettings?.eventStatus, "COMPLETED");
  await enforceRegistrationOpen();
  await saveOfficialEvent(owner, {
    ...active.officialInfo,
    opensAt: new Date(Date.now() + 60_000).toISOString(),
  });
  await assert.rejects(enforceRegistrationOpen(), /REGISTRATION_CLOSED/);
  await saveOfficialEvent(owner, active.officialInfo);
  await enforceRegistrationOpen();
  await assert.rejects(completeEvent(staff), /FORBIDDEN/);
  await completeEvent(owner);
  const done = await getPublicAnnouncement();
  assert.equal(done.eventStatus, "COMPLETED");
  assert.equal(done.freshRegistrationStatus, "CLOSED");
  assert.equal(done.announcement, null);
  await assert.rejects(quickToggleRegistration(owner, true));
  await assert.rejects(submitRegistration(application(81)), /REGISTRATION_CLOSED/);
  assert.equal(await db.collection("auditLogs").countDocuments({ action: "EVENT_COMPLETED" }), 1);
  console.log(
    "R06 PASS - draft isolation, scheduled gate, super admin completion, stale reopen blocked and audited",
  );
}
