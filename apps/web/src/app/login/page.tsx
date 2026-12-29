'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Phone, ShieldCheck } from 'lucide-react';
import { loginSchema, otpRequestSchema, otpVerifySchema } from '@rythumarket/validation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

export default function LoginPage() {
  const router = useRouter();
  const { refreshAuth, supabaseReady } = useApp();
  const [mode, setMode] = useState<'email' | 'otp' | 'forgot'>('email');
  const [otpChannel, setOtpChannel] = useState<'email' | 'sms'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [smsUnavailable, setSmsUnavailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const switchMode = (next: 'email' | 'otp' | 'forgot') => {
    setMode(next);
    setError(null);
    setMessage(null);
    setSmsUnavailable(false);
    setOtpSent(false);
    setOtp('');
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials');
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword(parsed.data);
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
      return;
    }
    await refreshAuth();
    router.push('/marketplace');
  };

  const handleOtpFlow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSmsUnavailable(false);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    if (otpChannel === 'email') {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setError('Enter a valid email address.');
        return;
      }
      if (!otpSent) {
        setLoading(true);
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: trimmedEmail,
          options: { shouldCreateUser: false },
        });
        setLoading(false);
        if (otpErr) {
          setError(otpErr.message);
          return;
        }
        setOtpSent(true);
        setMessage('OTP / magic sign-in code sent to your email. Check your inbox.');
      } else {
        if (otp.trim().length < 6) {
          setError('Enter the 6-digit code from your email.');
          return;
        }
        setLoading(true);
        const { error: verifyErr } = await supabase.auth.verifyOtp({
          email: trimmedEmail,
          token: otp.trim(),
          type: 'email',
        });
        setLoading(false);
        if (verifyErr) {
          setError(verifyErr.message);
          return;
        }
        await refreshAuth();
        router.push('/marketplace');
      }
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    const formattedPhone = phone.trim().startsWith('+91')
      ? `+91${digitsOnly.slice(-10)}`
      : `+91${digitsOnly}`;

    if (!otpSent) {
      const parsed = otpRequestSchema.safeParse({ phone: formattedPhone });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Enter a valid 10-digit Indian mobile number');
        return;
      }
      setLoading(true);
      const { error: otpErr } = await supabase.auth.signInWithOtp({ phone: formattedPhone });
      setLoading(false);
      if (otpErr) {
        const lower = otpErr.message.toLowerCase();
        if (lower.includes('phone provider') || lower.includes('phone logins are disabled') || lower.includes('sms')) {
          setSmsUnavailable(true);
          setError(
            'SMS OTP is not yet enabled in Supabase (no SMS gateway configured). Please use Email OTP or Email & Password to sign in.'
          );
        } else {
          setError(otpErr.message);
        }
        return;
      }
      setOtpSent(true);
      setMessage('OTP sent to your mobile number.');
    } else {
      const parsed = otpVerifySchema.safeParse({ phone: formattedPhone, token: otp });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Invalid OTP');
        return;
      }
      setLoading(true);
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp,
        type: 'sms',
      });
      setLoading(false);
      if (verifyErr) {
        setError(verifyErr.message);
        return;
      }
      await refreshAuth();
      router.push('/marketplace');
    }
  };

  const handleGoogleSignIn = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }
    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    setLoading(false);
    if (resetErr) setError(resetErr.message);
    else setMessage('Password reset email sent. Check your inbox.');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-forest/15 bg-white p-8 shadow-soft dark:bg-[#102117]">
        <div className="flex items-center gap-2 text-xs font-semibold text-forest">
          <ShieldCheck className="h-4 w-4" /> Secure Supabase Authentication
        </div>
        <h1 className="mt-2 font-heading text-2xl font-bold text-forest-dark dark:text-white">
          Sign in to RythuMarket
        </h1>

        {!supabaseReady && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            Configure <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in <code>apps/web/.env.local</code> to enable live authentication.
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-forest-soft/50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchMode('email')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              mode === 'email' ? 'bg-white text-forest-dark shadow-sm' : 'text-ink/70'
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Email & Password
          </button>
          <button
            type="button"
            onClick={() => switchMode('otp')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              mode === 'otp' ? 'bg-white text-forest-dark shadow-sm' : 'text-ink/70'
            }`}
          >
            <Phone className="h-3.5 w-3.5" /> OTP Sign-In
          </button>
        </div>

        {mode === 'email' && (
          <form onSubmit={handleEmailLogin} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-ink/80">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-ink/80">Password</label>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-xs font-medium text-forest hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={handleOtpFlow} className="mt-5 space-y-4">
            <div className="flex gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setOtpChannel('email');
                  setOtpSent(false);
                  setError(null);
                  setMessage(null);
                  setSmsUnavailable(false);
                }}
                className={`flex-1 rounded-lg border py-1.5 ${
                  otpChannel === 'email'
                    ? 'border-forest bg-forest-soft/40 text-forest-dark'
                    : 'border-forest/15 text-ink/65'
                }`}
              >
                Email OTP (Instant)
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpChannel('sms');
                  setOtpSent(false);
                  setError(null);
                  setMessage(null);
                  setSmsUnavailable(false);
                }}
                className={`flex-1 rounded-lg border py-1.5 ${
                  otpChannel === 'sms'
                    ? 'border-forest bg-forest-soft/40 text-forest-dark'
                    : 'border-forest/15 text-ink/65'
                }`}
              >
                Mobile SMS OTP
              </button>
            </div>

            {otpChannel === 'email' ? (
              <div>
                <label className="text-xs font-semibold text-ink/80">Registered Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
                />
              </div>
            ) : (
              <div>
                <label className="text-xs font-semibold text-ink/80">Indian Mobile Number (10 digits)</label>
                <input
                  type="tel"
                  required
                  placeholder="+919876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
                />
              </div>
            )}

            {otpSent && (
              <div>
                <label className="text-xs font-semibold text-ink/80">6-Digit OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-forest dark:bg-[#0b1610]"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : otpSent
                  ? 'Verify OTP & Sign In'
                  : otpChannel === 'email'
                    ? 'Send Email OTP'
                    : 'Send SMS OTP'}
            </button>
            {smsUnavailable && (
              <button
                type="button"
                onClick={() => {
                  setOtpChannel('email');
                  setError(null);
                  setSmsUnavailable(false);
                }}
                className="w-full rounded-xl border border-forest/25 bg-forest-soft/30 py-2 text-xs font-semibold text-forest-dark hover:bg-forest-soft/60"
              >
                Use Email OTP Instead (Works Immediately)
              </button>
            )}
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-ink/80">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-dark"
            >
              Send Reset Link
            </button>
            <button
              type="button"
              onClick={() => setMode('email')}
              className="w-full text-xs font-semibold text-forest hover:underline"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}
        {message && <p className="mt-3 text-xs font-medium text-forest">{message}</p>}

        <div className="mt-5 border-t border-forest/10 pt-5">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full rounded-xl border border-forest/20 bg-white py-2.5 text-sm font-semibold text-ink hover:bg-forest-soft/40 dark:bg-[#0b1610] dark:text-white"
          >
            Continue with Google
          </button>
          <p className="mt-4 text-center text-xs text-ink/65">
            New to RythuMarket?{' '}
            <Link href="/register" className="font-bold text-forest hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
