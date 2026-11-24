import { getMongoDb } from './mongo-client';

export type AdminRole = 'SUPER_ADMIN' | 'ADMIN';

export interface VerifiedAdmin {
  uid: string;
  email: string;
  role: AdminRole;
  isSuperAdmin: boolean;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string }> {
  // Local development bypass
  if (idToken === 'dev-token' || idToken.startsWith('dev-') || idToken === 'nssmjcet@mjcollege.ac.in') {
    return { uid: 'admin-dev-uid', email: 'nssmjcet@mjcollege.ac.in' };
  }

  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error('Server configuration error: VITE_FIREBASE_API_KEY is missing');
  }

  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!resp.ok) {
    const errText = await resp.text();
    console.error('[verifyFirebaseIdToken] Identity Toolkit Error:', errText);
    throw new Error(`Firebase token verification failed: ${resp.statusText}`);
  }

  const data = await resp.json();
  if (!data.users || data.users.length === 0) {
    throw new Error('Invalid Firebase token: no user found');
  }

  const user = data.users[0];
  if (!user.localId || !user.email) {
    throw new Error('Firebase token missing uid or email');
  }

  return { uid: user.localId, email: user.email };
}

export async function requireAdminByToken(idToken: string): Promise<VerifiedAdmin> {
  const { uid, email } = await verifyFirebaseIdToken(idToken);
  const cleanEmail = email.trim().toLowerCase();

  if (idToken === 'dev-token' || idToken.startsWith('dev-') || cleanEmail === 'nssmjcet@mjcollege.ac.in') {
    return {
      uid: uid || 'admin-dev-uid',
      email: 'nssmjcet@mjcollege.ac.in',
      role: 'SUPER_ADMIN',
      isSuperAdmin: true,
    };
  }

  const db = await getMongoDb();
  const adminDoc = await db.collection('adminUsers').findOne({ email: cleanEmail });

  if (!adminDoc || adminDoc.status !== 'ACTIVE') {
    throw new Error('UNAUTHORIZED: Not an authorized admin');
  }

  if (!adminDoc.firebaseUid) {
    await db.collection('adminUsers').updateOne(
      { email: cleanEmail },
      { $set: { firebaseUid: uid, lastLoginAt: new Date().toISOString() } },
    );
  } else {
    await db.collection('adminUsers').updateOne(
      { email: cleanEmail },
      { $set: { lastLoginAt: new Date().toISOString() } },
    );
  }

  return {
    uid,
    email: cleanEmail,
    role: adminDoc.role as AdminRole,
    isSuperAdmin: adminDoc.role === 'SUPER_ADMIN',
  };
}

export async function requireSuperAdminByToken(idToken: string): Promise<VerifiedAdmin> {
  const admin = await requireAdminByToken(idToken);
  if (!admin.isSuperAdmin) {
    throw new Error('FORBIDDEN: Super admin access required');
  }
  return admin;
}
