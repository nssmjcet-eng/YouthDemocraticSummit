import { requireStaffEntry } from '@/lib/staff-entry';
import { adminTabSearch } from '@/config/admin-navigation';
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { firebaseAuth } from '@/integrations/firebase/client';
import { checkAdminSession } from '@/functions/auth';

type DashboardSession = {
  user: { id: string; email: string | null };
  idToken: string;
  permissions: readonly string[];
  isSuperAdmin: boolean;
  adminRole: 'SUPER_ADMIN' | 'ADMIN' | null;
};
let lastSession: { value: DashboardSession; checkedAt: number } | undefined;

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async ({ location, cause }) => {
    if (cause !== "stay") await requireStaffEntry();
    const search = adminTabSearch({ tab: new URLSearchParams(location.searchStr).get('tab') });
    const auth = firebaseAuth;
    if (!auth) throw redirect({ to: '/auth', search });
    // Wait for Firebase auth state to resolve
    let user = auth.currentUser;
    if (!user) {
      await new Promise<void>((resolve) => {
        const unsub = auth.onAuthStateChanged((u) => {
          user = u;
          unsub();
          resolve();
        });
        setTimeout(resolve, 1500);
      });
    }

    if (user) {
      try {
        const idToken = await user.getIdToken();
        if (cause === 'stay' && lastSession && lastSession.value.idToken === idToken &&
            lastSession.value.user.id === user.uid && Date.now() - lastSession.checkedAt < 30_000) {
          return lastSession.value;
        }
        const result = await checkAdminSession({ data: { idToken } });
        if (result.authorized) {
          const value = {
            user: { id: user.uid, email: user.email },
            idToken,
            isSuperAdmin: result.isSuperAdmin,
            adminRole: result.role,
            permissions: result.permissions,
          };
          lastSession = { value, checkedAt: Date.now() };
          return value;
        }
      } catch (err) {
        console.warn('Admin session check failed:', err);
      }
    }

    throw redirect({ to: '/auth', search });
  },
  component: () => <Outlet />,
});
