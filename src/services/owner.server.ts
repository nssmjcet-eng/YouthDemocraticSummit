import { createHash } from "node:crypto";

// Keep the existing owner identity out of public settings and browser bundles.
// The caller must still verify the Google account and the bound Firebase UID.
const ownerDigest = "f54d12c22da3a9ed0eb8b72f64261f3f07a7ebe646ed6309516436265a7d1ea0";

export const ownerIdentity = {
  matches(email: unknown): boolean {
    return (
      typeof email === "string" &&
      createHash("sha256").update(email.toLowerCase()).digest("hex") === ownerDigest
    );
  },
};
