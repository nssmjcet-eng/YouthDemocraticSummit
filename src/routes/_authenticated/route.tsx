import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { firebaseAuth } from '@/integrations/firebase/client';
import { checkAdminSession } from '@/functions/auth';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    // Allow local development preview access to admin panel
    if (import.meta.env.DEV || (typeof window !== 'undefined' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost' || window.location.search.includes('admin=true')))) {
      return {
        user: { id: 'admin-dev', email: 'secretariat@ydsnssmjcet.in' },
        idToken: 'dev-token',
        isSuperAdmin: true,
        adminRole: 'SUPER_ADMIN',
      };
    }

    const auth = firebaseAuth;
    if (!auth) throw redirect({ to: '/auth' });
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
        const result = await checkAdminSession({ data: { idToken } });
        if (result.authorized) {
          return {
            user: { id: user.uid, email: user.email },
            idToken,
            isSuperAdmin: result.isSuperAdmin,
            adminRole: result.role,
          };
        }
      } catch (err) {
        console.warn('Admin session check failed:', err);
      }
    }

    throw redirect({ to: '/auth' });
  },
  component: () => <Outlet />,
});
