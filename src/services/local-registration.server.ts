import { identityKeys, duplicateNotice } from "@/config/delegation-identity";
import { createHash, randomUUID } from "node:crypto";
import { link, readdir, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { RegistrationRequest } from "@/config/registration";

function isFileError(error: unknown, code: string) {
  return error instanceof Error && "code" in error && error.code === code;
}

async function save(data: RegistrationRequest) {
  const folder = resolve(".yds-preview.local", "applications");
  const identity = createHash("sha256").update(data.teamLeader.email).digest("hex");
  const target = resolve(folder, `${identity}.json`);
  const temporary = resolve(folder, `${randomUUID()}.tmp`);
  const applicationId = `YDS-TEST-${randomUUID().slice(0, 8).toUpperCase()}`;

  await mkdir(folder, { recursive: true, mode: 0o700 });
  const keys = new Set(identityKeys(data,true));
  for(const file of await readdir(folder)){
    if(!file.endsWith(".json"))continue;
    const prior=JSON.parse(await readFile(resolve(folder,file),"utf8"));
    if(prior.teamLeader?.email === data.teamLeader.email && prior.requestId && prior.requestId === data.requestId)return {applicationId:prior.applicationId};
    if(identityKeys(prior).some(key=>keys.has(key)))throw new Error("DUPLICATE: "+duplicateNotice);
  }
  try {
    await writeFile(
      temporary,
      JSON.stringify({ applicationId, submittedAt: new Date().toISOString(), ...data, status: "PENDING", assignedPartyId: null, assignedPartyName: null }),
      { flag: "wx", mode: 0o600 },
    );
    try {
      // Publish the fully written file atomically and fail if another submission used the same leader.
      await link(temporary, target);
    } catch (error) {
      if (!isFileError(error, "EEXIST")) throw error;
      const saved = JSON.parse(await readFile(target, "utf8")) as {
        applicationId: string;
        requestId?: string;
      };
      if (data.requestId && saved.requestId === data.requestId)
        return { applicationId: saved.applicationId };
      throw new Error("DUPLICATE: This leader already has a saved test application.");
    }
    return { applicationId };
  } finally {
    await unlink(temporary).catch(() => undefined);
  }
}

let pending = Promise.resolve();
export function saveLocalRegistration(data:RegistrationRequest){
  const write = pending.then(()=>save(data));
  pending = write.then(()=>undefined,()=>undefined);
  return write;
}
