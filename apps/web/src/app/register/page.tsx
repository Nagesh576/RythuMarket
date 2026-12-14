'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Sprout, ShoppingBag, Truck } from 'lucide-react';
import { registerSchema } from '@rythumarket/validation';
import { TELANGANA_DISTRICTS } from '@rythumarket/shared';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

function RegisterForm() {
  const searchParams = useSearchParams();
  const initialRole = searchParams.get('role');
  const [role, setRole] = useState<'farmer' | 'buyer' | 'delivery_partner'>(
    initialRole === 'farmer' || initialRole === 'delivery_partner' ? initialRole : 'buyer'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [farmName, setFarmName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'te'>('en');
  const [districtSlug, setDistrictSlug] = useState(searchParams.get('district') ?? 'hyderabad');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone,
      password,
      role,
      preferredLanguage,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your registration details.');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    const { error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          role: parsed.data.role,
          preferred_language: parsed.data.preferredLanguage,
          farm_name: role === 'farmer' ? farmName || `${parsed.data.fullName} Farm` : undefined,
          district_slug: districtSlug,
        },
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    setSuccess(
      'Registration successful! Please check your email to verify your account, then sign in.'
    );
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-3xl border border-forest/15 bg-white p-8 shadow-soft dark:bg-[#102117]">
        <h1 className="font-heading text-2xl font-bold text-forest-dark dark:text-white">
          Join RythuMarket Telangana
        </h1>
        <p className="mt-1 text-xs text-ink/65">
          Select your role to register. Administrator accounts are provisioned separately via a protected process.
        </p>

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {[
            { id: 'buyer' as const, label: 'Buyer', te: 'కొనుగోలుదారు', icon: ShoppingBag },
            { id: 'farmer' as const, label: 'Farmer', te: 'రైతు', icon: Sprout },
            { id: 'delivery_partner' as const, label: 'Delivery', te: 'డెలివరీ', icon: Truck },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition ${
                role === item.id
                  ? 'border-forest bg-forest-soft/70 text-forest-dark shadow-sm'
                  : 'border-forest/15 hover:bg-forest-soft/30'
              }`}
            >
              <item.icon className="h-5 w-5 text-forest" />
              <span className="mt-1.5 text-xs font-bold">{item.label}</span>
              <span className="text-[10px] text-ink/60">{item.te}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Mobile Number</label>
              <input
                type="tel"
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              />
            </div>
          </div>

          {role === 'farmer' && (
            <div>
              <label className="text-xs font-semibold">Farm Name</label>
              <input
                type="text"
                placeholder="e.g., Sri Venkateswara Organic Farm"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold">Telangana District (33 Preloaded)</label>
              <select
                value={districtSlug}
                onChange={(e) => setDistrictSlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              >
                {TELANGANA_DISTRICTS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name} ({d.name_te})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'te')}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold">Password (min 8 chars, 1 uppercase, 1 number)</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610]"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          {success && <p className="rounded-xl bg-forest-soft p-3 text-xs font-semibold text-forest-dark">{success}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white shadow-soft hover:bg-forest-dark disabled:opacity-60"
          >
            {loading ? 'Creating account...' : `Register as ${role.replace('_', ' ')}`}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink/65">
          Already registered?{' '}
          <Link href="/login" className="font-bold text-forest hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl px-4 py-12">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
