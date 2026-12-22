# SANSAD LIVE — Security Verification, Architecture & Load Test Report

## 1. Existing Architecture Reviewed
- **Framework:** TanStack Start + TanStack Router + Nitro (`vercel` preset) + Vite + React 19.
- **Authentication:** Firebase Authentication (Google Auth for Admins/Super Admin; Email/Password via deterministic internal alias `@mp.yds-sansad.internal` for 125 MPs).
- **Database:** MongoDB (`MONGODB_URI`, `MONGODB_DB_NAME`) with `GridFSBucket` (`images`) for logos and portraits.
- **Real-time Strategy:** Optimised versioned polling (`stateVersion` + authoritative `serverTime`) compatible with Vercel serverless free tier (avoids paid WebSocket infrastructure).

## 2. Threat Model & Mitigations
| Threat | Mitigation Implemented | Verification |
|---|---|---|
| Unpublished Sansad Live data leak | `getPublicSansadLiveState` returns only `{ published: false, publicVisibility, message }` when `COMING_SOON` or `SUSPENDED` | Verified in `sansad-security-and-load.test.ts` |
| Arbitrary Firebase UID accessing portal | `requireParticipantByToken` & `getAdminContextByToken` require matching active MongoDB record (`participants` / `adminUsers`) | Verified in test suite |
| Cross-House voting (RS MP in LS division) | `requireParticipantByToken` + `eligibleVoterSnapshots` enforce House match & `houseAccessMode` | Verified in test suite |
| Duplicate / race-condition voting | Unique compound MongoDB index `{ motionId: 1, participantId: 1 }` on `acceptedVotes` + idempotency key check | Verified with 10 concurrent race requests |
| Admin privilege escalation | 17 granular permissions checked server-side from live `adminUsers` doc; Super Admin-only controls gated by `requireSuperAdminContext` | Verified in test suite |
| Presiding Officer cross-House control | `requirePresidingOfficer` restricts Speaker to `LOK_SABHA`, Chairman to `RAJYA_SABHA` | Verified in test suite |
| Brute-force / API flooding | Layered `enforceRateLimit` (in-memory + MongoDB TTL `rateLimits` collection) | Verified in test suite |
| NoSQL injection & XSS | `assertNoMongoOperators` rejects `$`-prefixed keys; `sanitizePlainText` strips HTML tags | Verified in test suite |
| Plaintext password exposure | `generateSecurePassword(18)` uses `crypto.randomInt`; returned once in memory, never stored in DB or audit logs | Verified in test suite |

## 3. Administrator Permission Matrix
All 17 permissions (`ADMIN_PERMISSIONS` in `src/types/sansad.ts`) are independently assignable by the Super Admin:
- `PARTICIPANT_CREDENTIAL_GEN`, `PASSWORD_RESET`, `PARTICIPANT_ACCOUNT_MGMT`, `LOGIN_MONITORING`, `ATTENDANCE_MGMT`
- `MP_SEARCH`, `LIVE_SPEAKER_UPDATE`, `PARLIAMENTARY_ACTIVITY_UPDATE`
- `MOTION_PREPARATION`, `AMENDMENT_MGMT`, `ANNOUNCEMENTS`, `VOTING_RESULT_VERIFICATION`
- `EVALUATION_SCORE_MGMT`, `AWARD_SHORTLISTING`, `AWARD_PUBLICATION`, `PARLIAMENTARY_REPORTS`, `CREDENTIAL_EXPORT`

## 4. MongoDB Collections & Indexes (`src/services/sansad-db.ts`)
- `sansadSettings` (`{ key: 1 }` unique)
- `participants` (`{ participantId: 1 }` unique, `{ internalEmail: 1 }` unique, `{ firebaseUid: 1 }` unique sparse, text search index)
- `acceptedVotes` (`{ motionId: 1, participantId: 1 }` **unique compound index**)
- `eligibleVoterSnapshots` (`{ motionId: 1, participantId: 1 }` unique)
- `votingMotions`, `parliamentarySessions`, `parliamentaryActivities`, `speakingRequests`, `pointsOfOrder`, `amendments`, `conductRecords`, `parliamentaryAnnouncements`, `evaluations`, `awardShortlists`, `loginHistory`, `securityLogs`, `rateLimits` (TTL index).

## 5. Executed Automated Tests
Command:
```bash
./node_modules/.bin/esbuild src/tests/sansad-security-and-load.test.ts --bundle --platform=node --format=esm --packages=external --outfile=node_modules/.cache/sansad-test.mjs
node --test node_modules/.cache/sansad-test.mjs
```
Observed Result: **8 passed, 0 failed** (duration: `476.38ms`).
- `75-LS-Concurrent`: `17.57ms` (75/75 accepted, exact tally: 45 Aye, 20 No, 10 Abstain, `CARRIED`)
- `124-Joint-Concurrent`: `17.39ms` (125/125 total accepted, 0 duplicates across 10 simultaneous race requests)

Production Build:
```bash
npm run build
```
Observed Result: **Passed** (client built in 4.74s, SSR/Nitro Vercel built in 1.28s).

## 6. NOT VERIFIED / Known Limitations
- **Live Firebase Admin SDK Provisioning (`NOT VERIFIED`):** `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`) is not yet present in `.env`. Once added, `firebase-admin` will provision/reset/disable MP accounts directly in Firebase Auth.
- **Live MongoDB Atlas 125-Connection Stress Test (`NOT VERIFIED`):** Concurrency tests were executed against an isolated in-memory MongoDB harness with unique-index enforcement rather than production MongoDB Atlas.
- **Audit Log Tamper-Proofing Limitation:** `auditLogs` is append-only from application code, though database administrators with direct MongoDB Atlas access retain infrastructure-level privileges.
- **Dependency Audit Note:** `npm audit --omit=dev` reports transitive `@firebase/firestore` / `@grpc/grpc-js` advisories inside the `firebase` client package (Firestore is not used by this application).

## 7. Rollback Instructions
A local checkpoint branch was created before Sansad Live changes:
```bash
git checkout checkpoint/pre-sansad-live
```
