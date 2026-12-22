import { ObjectId } from "mongodb";
import { getMongoDb } from "./mongo-client";
import { verifyIdTokenServer } from "./firebase-admin";
import { requireSuperAdminContext } from "./sansad-auth";
import { appendAuditLog } from "./sansad-db";

export async function requireJudge(token: string) {
  const user = await verifyIdTokenServer(token, { checkRevoked: true, administrative: true });
  const email = user.email?.trim().toLowerCase();
  if (!email || !user.emailVerified || user.provider !== "google.com")
    throw Error("Sign in with your verified judge account.");
  const db = await getMongoDb();
  if (!(await db.collection<{ _id: string }>("judges").findOne({ _id: email })))
    throw Error("This account has not been appointed as a judge.");
  return { email };
}
export async function listJudges(token: string) {
  await requireSuperAdminContext(token);
  const db = await getMongoDb();
  return (await db.collection<{ _id: string }>("judges").find({}).sort({ _id: 1 }).toArray()).map(
    (j) => j._id,
  );
}
export async function appointJudge(token: string, address: string, enabled: boolean) {
  const actor = await requireSuperAdminContext(token);
  const email = address.trim().toLowerCase();
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    typeof enabled !== "boolean"
  )
    throw Error("Enter a valid judge email.");
  const db = await getMongoDb();
  const judges = db.collection<{ _id: string; appointedBy: string }>("judges");
  if (enabled)
    await judges.updateOne(
      { _id: email },
      { $setOnInsert: { appointedBy: actor.email } },
      { upsert: true },
    );
  else await judges.deleteOne({ _id: email });
  await appendAuditLog(db, {
    collection: "judges",
    documentId: email,
    action: enabled ? "Appointed judge" : "Revoked judge access",
    adminEmail: actor.email,
  });
  return { success: true };
}
export async function judgingRoster(token: string) {
  const { email } = await requireJudge(token);
  const db = await getMongoDb();
  const [members, scores] = await Promise.all([
    db
      .collection<{participantId:string;fullName:string;house:string;seatNumber:number}>("participants")
      .find(
        { house: { $in: ["LOK_SABHA", "RAJYA_SABHA"] } },
        { projection: { participantId: 1, fullName: 1, house: 1, seatNumber: 1 } },
      )
      .sort({ house: 1, seatNumber: 1 })
      .toArray(),
    db
      .collection<{participantId:string;judgeEmail:string;criteriaScores:Record<string,number>;remarks:string}>("evaluations")
      .find(
        { judgeEmail: email },
        { projection: { participantId: 1, criteriaScores: 1, remarks: 1 } },
      )
      .toArray(),
  ]);
  return members.map((m) => {
    const s = scores.find((e) => e.participantId === m.participantId);
    return {
      id: String(m.participantId),
      name: String(m.fullName),
      house: String(m.house),
      scores: s?.criteriaScores as Record<string, number> | undefined,
      remarks: String(s?.remarks ?? ""),
    };
  });
}
export async function updateWinnerPortrait(
  token: string,
  category: string,
  participantId: string,
  photoId: string,
) {
  const actor = await requireSuperAdminContext(token);
  if (!/^[a-f\d]{24}$/i.test(photoId)) throw Error("Choose a portrait first.");
  const db = await getMongoDb();
  if (
    !(await db
      .collection("images.files")
      .findOne(
        {
          _id: new ObjectId(photoId),
          "metadata.contentType": { $in: ["image/webp", "image/jpeg", "image/png"] },
        },
        { projection: { _id: 1 } },
      ))
  )
    throw Error("Portrait upload not found.");
  const mp = await db
    .collection<{participantId:string;fullName:string;house:string;seatNumber:number}>("participants")
    .findOne({ participantId }, { projection: { fullName: 1 } });
  if (!mp) throw Error("MP no longer on roster.");
  const result = await db
    .collection("awardShortlists")
    .updateOne(
      { category, "nominees.participantId": participantId },
      { $set: { "nominees.$.photoId": photoId, "nominees.$.fullName": mp.fullName } },
    );
  if (!result.matchedCount) throw Error("Award recipient not found.");
  await appendAuditLog(db, {
    collection: "awardShortlists",
    documentId: category,
    action: "Updated recipient portrait for " + participantId,
    adminEmail: actor.email,
  });
  return { success: true };
}
