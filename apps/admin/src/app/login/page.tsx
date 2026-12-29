'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, Lock, ShieldCheck, Sprout } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { useAdmin } from '@/components/providers/AdminProvider';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAdmin } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get('error') === 'unauthorized'
      ? 'Access denied. Administrator authorization is required.'
      : null
  );
  const [info, setInfo] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const supabase = getAdminSupabase();
    if (!supabase) {
      setError('Supabase environment variables are not configured.');
      return;
    }

    setLoading(true);
    const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    if (authErr || !data.user) {
      setLoading(false);
      setError(authErr?.message ?? 'Invalid administrator credentials.');
      return;
    }

    // Check if MFA (TOTP) challenge is required
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = factors?.totp?.find((f) => f.status === 'verified');
    if (verifiedTotp && !mfaFactorId) {
      setMfaFactorId(verifiedTotp.id);
      setLoading(false);
      setInfo('Enter your 6-digit authenticator app code to complete MFA verification.');
      return;
    }

    // Verify admin authorization
    const [{ data: adminRoles }, { data: legacyRoles }] = await Promise.all([
      supabase.from('admin_user_roles').select('id').eq('user_id', data.user.id).eq('is_active', true),
      supabase.from('user_roles').select('role').eq('user_id', data.user.id).eq('role', 'admin'),
    ]);

    if (!adminRoles?.length && !legacyRoles?.length) {
      await supabase.auth.signOut();
      setLoading(false);
      setError('This account does not have Administrator privileges.');
      return;
    }

    await supabase.from('admin_login_events').insert({
      user_id: data.user.id,
      email: data.user.email,
      event_type: 'login_success',
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });

    await refreshAdmin();
    setLoading(false);
    router.replace('/');
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getAdminSupabase();
    if (!supabase || !mfaFactorId) return;
    setLoading(true);
    setError(null);
    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
      factorId: mfaFactorId,
    });
    if (chErr || !challenge) {
      setLoading(false);
      setError(chErr?.message ?? 'MFA challenge failed.');
      return;
    }
    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId: mfaFactorId,
      challengeId: challenge.id,
      code: mfaCode.trim(),
    });
    setLoading(false);
    if (verErr) {
      setError(verErr.message);
      return;
    }
    await refreshAdmin();
    router.replace('/');
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getAdminSupabase();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email);
    setLoading(false);
    if (resetErr) setError(resetErr.message);
    else setInfo('Password reset link sent to your administrator email.');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-forest-dark via-forest to-[#0f3d21] p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl dark:bg-[#102117]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white shadow">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-forest-dark dark:text-white">
              RythuMarket Super Admin
            </h1>
            <p className="text-xs font-medium text-gray-500">
              Enterprise Control Plane • Restricted Access
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-xl bg-forest-soft/60 px-3.5 py-2.5 text-xs font-semibold text-forest-dark">
          <ShieldCheck className="h-4 w-4 shrink-0 text-forest" />
          <span>Server-verified RBAC &amp; Supabase RLS enforced</span>
        </div>

        {mfaFactorId ? (
          <form onSubmit={handleMfaVerify} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold">6-Digit MFA Code</label>
              <input
                type="text"
                maxLength={6}
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-4 py-3 text-center text-lg tracking-[0.4em] outline-none focus:border-forest"
              />
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            {info && <p className="text-xs font-semibold text-forest">{info}</p>}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-dark"
            >
              <KeyRound className="h-4 w-4" /> Verify MFA &amp; Enter Portal
            </button>
          </form>
        ) : mode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold text-charcoal dark:text-gray-200">
                Administrator Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rythumarket.in"
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#09130d]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-charcoal dark:text-gray-200">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  Reset password
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#09130d]"
              />
            </div>

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            {info && <p className="text-xs font-semibold text-forest">{info}</p>}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-3 text-sm font-bold text-white shadow-lg transition hover:bg-forest-dark disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Verifying Credentials...' : 'Sign In to Super Admin'}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasswordReset} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold">Administrator Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest"
              />
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            {info && <p className="text-xs font-semibold text-forest">{info}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white"
            >
              Send Reset Link
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-xs font-semibold text-forest hover:underline"
            >
              Back to Admin Login
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-[11px] text-gray-500">
          Public registration is disabled. Only Super Admins can provision administrator accounts.
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading Admin Auth...</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
