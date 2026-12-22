import { getAdminContextByToken } from './sansad-auth';
import type { AdminPermission } from '../types/sansad';
export type AdminRole = 'SUPER_ADMIN' | 'ADMIN';

export interface VerifiedAdmin {
  uid: string;
  email: string;
  role: AdminRole;
  isSuperAdmin: boolean;
  permissions: AdminPermission[];
}

export async function requireAdminByToken(idToken: string): Promise<VerifiedAdmin> {
  const { uid, email, role, isSuperAdmin, permissions } = await getAdminContextByToken(idToken);
  return {uid, email, role, isSuperAdmin, permissions};
}

export async function requireSuperAdminByToken(idToken: string): Promise<VerifiedAdmin> {
  const admin = await requireAdminByToken(idToken);
  if (!admin.isSuperAdmin) {
    throw new Error('FORBIDDEN: Super admin access required');
  }
  return admin;
}
