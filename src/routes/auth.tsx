import { requireStaffEntry } from '@/lib/staff-entry';
import { adminTabSearch } from '@/config/admin-navigation';
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { firebaseAuth, googleProvider } from "@/integrations/firebase/client";
import { signInWithPopup, onAuthStateChanged, signOut as fbSignOut } from "firebase/auth";
import { checkAdminSession } from "@/functions/auth";
import logo from "@/assets/nss-logo.png";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: requireStaffEntry,
  validateSearch: adminTabSearch,
  head: () => ({
    meta: [
      { title: "Admin Portal — YDS 2026" },
      { name: "description", content: "Sign in to manage the YDS 2026 website." },
    ],
  }),
  component: AuthPage,
});

async function isAuthorisedAdmin(idToken: string): Promise<boolean> {
  try {
    const result = await checkAdminSession({ data: { idToken } });
    return result.authorized === true;
  } catch {
    return false;
  }
}

function GoogleG() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const { tab } = Route.useSearch();
  useEffect(() => {
    if (import.meta.env.DEV && window.location.hostname === "127.0.0.1") {
      const address = new URL(window.location.href);
      address.hostname = "localhost";
      window.location.replace(address.href);
    }
  }, []);
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [deniedEmail, setDeniedEmail] = useState("");

  useEffect(() => {
    const auth = firebaseAuth;
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const idToken = await user.getIdToken();
          const ok = await isAuthorisedAdmin(idToken);
          if (ok) {
            navigate({ to: "/admin", search: tab ? { tab } : {}, replace: true });
          } else {
            await fbSignOut(auth);
            setDeniedEmail(user.email ?? "");
            setDenied(true);
          }
        } catch {
          await fbSignOut(auth);
          setDeniedEmail(user.email ?? "");
          setDenied(true);
        }
      }
    });
    return () => unsub();
  }, [navigate, tab]);

  const doSignIn = async () => {
    const auth = firebaseAuth;
    if (!auth) return;
    setLoginError("");
    setBusy(true);
    setDenied(false);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const ok = await isAuthorisedAdmin(idToken);
      if (ok) {
        navigate({ to: "/admin", search: tab ? { tab } : {}, replace: true });
      } else {
        await fbSignOut(auth);
        setDeniedEmail(result.user.email ?? "");
        setDenied(true);
      }
    } catch (err: any) {
      if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(err?.code)) {
        setLoginError(err.code === "auth/unauthorized-domain" ? "Google sign-in is unavailable on this hostname. Open the local preview using localhost." : "Google sign-in could not finish. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full relative flex items-center justify-center p-4 overflow-hidden"
      style={{
        background:
          "linear-gradient(120deg, #f6d5b0 0%, #fbf5ee 36%, #ffffff 50%, #f1f8f2 66%, #b7deb9 100%)",
      }}
    >
      {/* Subtle Ashoka Chakra / Parliamentary Wheel Watermark */}
      <svg
        viewBox="0 0 200 200"
        className="absolute w-[440px] h-[440px] text-slate-400/20 pointer-events-none select-none"
        aria-hidden="true"
      >
        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="4" />
        <circle cx="100" cy="100" r="72" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="16" fill="none" stroke="currentColor" strokeWidth="2.5" />
        {Array.from({ length: 24 }).map((_, i) => {
          const rad = (i * 15 * Math.PI) / 180;
          const x1 = 100 + 16 * Math.cos(rad);
          const y1 = 100 + 16 * Math.sin(rad);
          const x2 = 100 + 70 * Math.cos(rad);
          const y2 = 100 + 70 * Math.sin(rad);
          return (
            <line
              key={i}
              x1={x1.toFixed(4)}
              y1={y1.toFixed(4)}
              x2={x2.toFixed(4)}
              y2={y2.toFixed(4)}
              stroke="currentColor"
              strokeWidth="1.4"
            />
          );
        })}
      </svg>

      {/* Centered Admin Portal Card */}
      <div className="relative z-10 w-full max-w-[400px] bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden">
        {/* Top Saffron + Green Split Bar */}
        <div className="h-1 w-full flex">
          <div className="w-1/2 bg-[#ff9933]" />
          <div className="w-1/2 bg-[#138808]" />
        </div>

        <div className="px-8 pt-6 pb-8 space-y-5">
          <div className="flex items-start">
            <img src={logo} alt="NSS MJCET" className="w-14 h-14 object-contain" />
          </div>

          <div className="text-center space-y-1.5">
            <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#e67e22]">
              NSS MJCET
            </p>
            <h1 className="text-xl font-bold tracking-wide text-slate-900 uppercase">
              {denied ? "Access Restricted" : "Admin Portal"}
            </h1>
            {denied ? (
              <p className="text-xs text-rose-600 leading-relaxed pt-1">
                The account {deniedEmail} does not have access to the NSS MJCET admin portal.
                Contact GB if you need organiser access.
              </p>
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed pt-1">
                Sign in with an authorized Google account to manage the YDS 2026 website.
              </p>
            )}
          </div>

          {loginError && <p role="alert">{loginError}</p>}
          <button
            type="button"
            disabled={busy || !firebaseAuth}
            onClick={doSignIn}
            aria-label={firebaseAuth ? undefined : "Google sign-in unavailable in this preview"}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <GoogleG />
            <span>
              {busy ? "Signing in…" : denied ? "Sign in with another account" : "Sign in with Google"}
            </span>
          </button>

          <p className="text-[11px] text-center text-slate-400">
            Access is restricted to authorized NSS MJCET organizers only.
          </p>

          <div className="text-center pt-1">
            <a href="/" className="text-xs text-slate-500 hover:text-slate-800 transition-colors">
              ← Back to YDS 2026
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
