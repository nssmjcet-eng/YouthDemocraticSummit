import "@/components/sansad/chamber.css";
import { createFileRoute, useNavigate, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { participantAuth as firebaseAuth } from '@/integrations/firebase/client';
import { normalizeParticipantId, participantIdToInternalEmail } from '@/types/sansad';
import { participantRecordFailedLogin, participantRecordLogin } from '@/functions/sansad';
import { ReviewShell } from '@/components/review/ReviewShell';
import '@/components/review/community.css';
import '@/components/sansad/sansad.css';

export const Route = createFileRoute('/participants/')({
  head: () => ({
    meta: [
      { title: 'MP Portal Login — SANSAD LIVE | Youth Democratic Summit' },
      { name: 'description', content: 'Member of Parliament login for Sansad Live.' },
    ],
  }),
  component: ParticipantLoginPage,
});

function ParticipantLoginPage() {
  const navigate = useNavigate();
  const [participantId, setParticipantId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const normalizedId = normalizeParticipantId(participantId);
    if (!/^YDS-(LS|RS)-\d{3}$/.test(normalizedId) || !password || password.length < 8) {
      setError('Invalid Participant ID or password.');
      return;
    }
    if (!firebaseAuth) {
      setError('Authentication service is not configured.');
      return;
    }

    setLoading(true);
    try {
      const internalEmail = participantIdToInternalEmail(normalizedId);
      const cred = await signInWithEmailAndPassword(firebaseAuth, internalEmail, password);
      const idToken = await cred.user.getIdToken();
      await participantRecordLogin({
        data: {
          idToken,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        },
      });
      await navigate({ to: '/participants/dashboard' });
    } catch (err: any) {
      await signOut(firebaseAuth).catch(() => undefined);
      await participantRecordFailedLogin({ data: { participantId: normalizedId } }).catch(
        () => undefined
      );
      const msg = String(err?.message || '');
      if (msg.includes('RATE_LIMITED') || msg.includes('too-many-requests')) {
        setError('Too many failed attempts. Please wait a few minutes or contact an administrator.');
      } else if (
        msg.includes('PORTAL_DISABLED') ||
        msg.includes('HOUSE_LOCKED') ||
        msg.includes('HOUSE_RESTRICTED')
      ) {
        setError(msg.replace(/^[A-Z_]+:\s*/, ''));
      } else if (msg.includes('ACCOUNT_SUSPENDED')) {
        setError('Your parliamentary account is currently suspended. Contact the organising committee.');
      } else {
        setError('Invalid Participant ID or password.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ReviewShell name="chamber-page">
      <header className="declaration-head">
        <div className="summit-width">
          <span className="folio-label">SANSAD LIVE · MEMBER ACCESS</span>
          <h1>
            MP Parliamentary <em>Portal.</em>
          </h1>
          <p>
            Sign in using your assigned Participant ID (YDS-LS-001 to YDS-LS-075 or YDS-RS-001 to
            YDS-RS-050) and credential password.
          </p>
        </div>
      </header>

      <div className="summit-width summit-content sansad-parchment">
        <div className="max-w-md mx-auto sansad-glass-featured p-7 sm:p-8 space-y-6">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-rose-900 text-xs flex items-start gap-2.5"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1c2e22] mb-1.5" htmlFor="mp-id">
                Participant ID
              </label>
              <input
                id="mp-id"
                type="text"
                autoComplete="username"
                placeholder="YDS-LS-001"
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value.toUpperCase())}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#243a2d]/25 text-[#1c2e22] font-mono text-sm focus:outline-none focus:border-[#ab663b]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1c2e22] mb-1.5" htmlFor="mp-pwd">
                Password
              </label>
              <div className="relative">
                <input
                  id="mp-pwd"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#243a2d]/25 text-[#1c2e22] text-sm focus:outline-none focus:border-[#ab663b]"
                />
                <Lock size={15} className="absolute right-3.5 top-3 text-[#526052]" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="summit-button w-full justify-center gap-2"
            >
              {loading ? 'Verifying Credentials…' : 'Enter Parliamentary Chamber'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="pt-4 border-t border-[#243a2d]/15 text-center text-xs text-[#526052] space-y-1">
            <p>Credentials are issued exclusively by YDS Administrators.</p>
            <p>
              Looking for public proceedings?{' '}
              <Link to="/sansad-live" className="text-[#73552d] font-semibold underline">
                View Sansad Live
              </Link>
            </p>
          </div>
        </div>
      </div>
    </ReviewShell>
  );
}
