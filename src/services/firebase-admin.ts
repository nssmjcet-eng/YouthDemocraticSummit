import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

export interface DecodedFirebaseToken {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  provider?: string;
  authTime?: number;
}

export interface FirebaseAdminUserRecord {
  uid: string;
  email?: string;
  disabled: boolean;
}

type TokenVerifierOverride = (idToken: string) => Promise<DecodedFirebaseToken>;
let testTokenVerifier: TokenVerifierOverride | null = null;

/** Test-only hook for isolated security/integration tests (never active in production). */
export function setTestTokenVerifier(verifier: TokenVerifierOverride | null) {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Test token verifier cannot be set in production');
  }
  testTokenVerifier = verifier;
}

let cachedAdminApp: App | null = null;
let cachedAdminAuth: Auth | null = null;

function loadServiceAccountFromEnv() {
  const rawJson = process.env['FIREBASE_SERVICE_ACCOUNT_JSON'];
  if (rawJson && rawJson.trim().startsWith('{')) {
    try {
      return JSON.parse(rawJson);
    } catch (err) {
      console.error('[FirebaseAdmin] Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
    }
  }

  const projectId = process.env['FIREBASE_PROJECT_ID'] || process.env['VITE_FIREBASE_PROJECT_ID'];
  const clientEmail = process.env['FIREBASE_CLIENT_EMAIL'];
  const privateKey = process.env['FIREBASE_PRIVATE_KEY']?.replace(/\\n/g, '\n');

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean((process.env['YDS_REHEARSAL'] === 'true' && process.env['FIREBASE_AUTH_EMULATOR_HOST'] === '127.0.0.1:9099') || loadServiceAccountFromEnv() || process.env['GOOGLE_APPLICATION_CREDENTIALS']);
}

export function getFirebaseAdminAuth(): Auth | null {
  if (cachedAdminAuth) return cachedAdminAuth;
  const existing = getApps().find(app => app.name === (process.env['YDS_REHEARSAL'] === 'true' ? 'mp-rehearsal' : '[DEFAULT]'));
  if (existing) {
    cachedAdminApp = existing;
    cachedAdminAuth = getAuth(existing);
    return cachedAdminAuth;
  }

  if (process.env['YDS_REHEARSAL'] === 'true' && process.env['FIREBASE_AUTH_EMULATOR_HOST'] === '127.0.0.1:9099') {
    cachedAdminApp = initializeApp({projectId:'demo-yds-rehearsal'}, 'mp-rehearsal');
    cachedAdminAuth = getAuth(cachedAdminApp);
    return cachedAdminAuth;
  }
  const sa = loadServiceAccountFromEnv();
  if (sa) {
    cachedAdminApp = initializeApp({ credential: cert(sa) });
    cachedAdminAuth = getAuth(cachedAdminApp);
    return cachedAdminAuth;
  }

  if (process.env['GOOGLE_APPLICATION_CREDENTIALS']) {
    cachedAdminApp = initializeApp();
    cachedAdminAuth = getAuth(cachedAdminApp);
    return cachedAdminAuth;
  }

  return null;
}

export async function verifyIdTokenServer(
  idToken: string,
  options: { checkRevoked?: boolean; administrative?: boolean } = {}
): Promise<DecodedFirebaseToken> {
  if (!idToken || typeof idToken !== 'string' || idToken.length > 8192) {
    throw new Error('UNAUTHORIZED: Invalid token format');
  }

  if (testTokenVerifier) {
    return testTokenVerifier(idToken);
  }

  // Admins always authenticate against the real Google project, including during rehearsal.
  const adminAuth = options.administrative && process.env['FIREBASE_AUTH_EMULATOR_HOST']
    ? null : getFirebaseAdminAuth();
  if (adminAuth) {
    const decoded = await adminAuth.verifyIdToken(idToken, Boolean(options.checkRevoked));
    return {
      uid: decoded.uid,
      email: decoded.email || null,
      emailVerified: Boolean(decoded.email_verified),
      authTime: decoded.auth_time,
      provider: decoded.firebase.sign_in_provider,
    };
  }

  // Fallback to Firebase Identity Toolkit lookup (preserves existing Google Auth when Admin SDK SA is not yet configured)
  const apiKey = process.env['VITE_FIREBASE_API_KEY'];
  if (!apiKey) {
    throw new Error('Server configuration error: VITE_FIREBASE_API_KEY is missing');
  }

  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!resp.ok) {
    throw new Error(`UNAUTHORIZED: Firebase token verification failed (${resp.status})`);
  }

  const data = await resp.json();
  if (!data.users || data.users.length === 0) {
    throw new Error('UNAUTHORIZED: Invalid Firebase token');
  }

  const user = data.users[0];
  if (!user.localId || user.disabled) {
    throw new Error('UNAUTHORIZED: Account invalid or disabled');
  }

  // Identity Toolkit has verified this token before its sign-in method is read.
  const claims = JSON.parse(Buffer.from(idToken.split('.')[1] || '', 'base64url').toString());
  if (claims.sub !== user.localId) throw new Error('UNAUTHORIZED: Account identity mismatch');
  return {
    uid: user.localId,
    provider: claims.firebase?.sign_in_provider,
    email: user.email || null,
    emailVerified: Boolean(user.emailVerified),
  };
}

export async function createParticipantFirebaseAccount(params: {
  email: string;
  password: string;
  displayName: string;
}): Promise<{ uid: string }> {
  if (process.env['YDS_REHEARSAL'] === 'true' && process.env['FIREBASE_AUTH_EMULATOR_HOST'] !== '127.0.0.1:9099') {
    throw new Error('Connect a dedicated Firebase Auth emulator before changing rehearsal credentials.');
  }
  const adminAuth = getFirebaseAdminAuth();
  if (!adminAuth) {
    throw new Error(
      'FIREBASE_ADMIN_UNCONFIGURED: Add FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY) to .env to provision Firebase participant accounts securely.'
    );
  }

  try {
    const user = await adminAuth.createUser({
      email: params.email,
      password: params.password,
      displayName: params.displayName,
      emailVerified: true,
      disabled: false,
    });
    return { uid: user.uid };
  } catch (err: any) {
    if (err?.code === 'auth/email-already-exists') {
      const existing = await adminAuth.getUserByEmail(params.email);
      await adminAuth.updateUser(existing.uid, {
        password: params.password,
        displayName: params.displayName,
        emailVerified: true,
        disabled: false,
      });
      await adminAuth.revokeRefreshTokens(existing.uid);
      return { uid: existing.uid };
    }
    throw err;
  }
}

export async function resetParticipantFirebasePassword(uid: string, newPassword: string): Promise<void> {
  if (process.env['YDS_REHEARSAL'] === 'true' && process.env['FIREBASE_AUTH_EMULATOR_HOST'] !== '127.0.0.1:9099') {
    throw new Error('Connect a dedicated Firebase Auth emulator before changing rehearsal credentials.');
  }
  const adminAuth = getFirebaseAdminAuth();
  if (!adminAuth) {
    throw new Error('FIREBASE_ADMIN_UNCONFIGURED: Firebase Admin SDK is required to reset passwords.');
  }
  await adminAuth.updateUser(uid, { password: newPassword });
  await adminAuth.revokeRefreshTokens(uid);
}

export async function setParticipantFirebaseDisabled(uid: string, disabled: boolean): Promise<void> {
  if (process.env['YDS_REHEARSAL'] === 'true' && process.env['FIREBASE_AUTH_EMULATOR_HOST'] !== '127.0.0.1:9099') {
    throw new Error('Connect a dedicated Firebase Auth emulator before changing rehearsal credentials.');
  }
  const adminAuth = getFirebaseAdminAuth();
  if (!adminAuth) {
    throw new Error('FIREBASE_ADMIN_UNCONFIGURED: Firebase Admin SDK is required to update account status.');
  }
  await adminAuth.updateUser(uid, { disabled });
  if (disabled) {
    await adminAuth.revokeRefreshTokens(uid);
  }
}
