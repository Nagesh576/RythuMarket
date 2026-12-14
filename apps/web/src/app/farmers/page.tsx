'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, MapPin, Sprout, Star } from 'lucide-react';
import type { FarmerProfile } from '@rythumarket/types';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { DistrictSelector } from '@/components/ui/DistrictSelector';

export default function FarmersDirectoryPage() {
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [districtSlug, setDistrictSlug] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      let query = supabase
        .from('farmer_profiles')
        .select('*, district:districts(*), profile:profiles(id, full_name, avatar_url)')
        .order('created_at', { ascending: false })
        .limit(60);

      if (verifiedOnly) {
        query = query.eq('verification_status', 'verified');
      }

      const { data } = await query;
      let list = (data ?? []) as FarmerProfile[];
      if (districtSlug) {
        list = list.filter((f) => f.district?.slug === districtSlug);
      }
      setFarmers(list);
      setLoading(false);
    }
    load();
  }, [districtSlug, verifiedOnly]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
            Telangana Farmers Directory
          </h1>
          <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
            Discover verified growers across all 33 Telangana districts and buy directly from their farms
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-72">
            <DistrictSelector value={districtSlug} onChange={setDistrictSlug} />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs font-semibold dark:bg-[#102117]">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
            />
            Verified Only
          </label>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-forest-soft/40" />
          ))}
        </div>
      ) : farmers.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {farmers.map((farmer) => (
            <div
              key={farmer.id}
              className="rounded-2xl border border-forest/15 bg-white p-6 shadow-card dark:bg-[#102117]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                    {farmer.farm_name}
                  </h2>
                  <p className="text-xs text-ink/60">
                    {farmer.profile?.full_name ?? 'Telangana Farmer'}
                  </p>
                </div>
                {farmer.verification_status === 'verified' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-1 text-[11px] font-bold text-forest-dark">
                    <BadgeCheck className="h-3.5 w-3.5 text-forest" /> Verified
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-ink/70 dark:text-gray-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-forest" />
                  {farmer.district?.name ?? 'Telangana'}
                  {farmer.mandal_name ? `, ${farmer.mandal_name}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {farmer.rating_count > 0 ? farmer.rating_avg.toFixed(1) : 'New'}
                </span>
              </div>

              {farmer.crops_cultivated.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {farmer.crops_cultivated.slice(0, 5).map((crop) => (
                    <span
                      key={crop}
                      className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-forest-dark border border-forest/15"
                    >
                      {crop}
                    </span>
                  ))}
                </div>
              )}

              <Link
                href={`/marketplace?district=${farmer.district?.slug ?? ''}`}
                className="mt-4 inline-block text-xs font-bold text-forest hover:underline"
              >
                View Farm Produce →
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-forest/25 bg-white p-12 text-center dark:bg-[#102117]">
          <Sprout className="mx-auto h-10 w-10 text-forest" />
          <h2 className="mt-3 font-heading text-lg font-bold">No Farmers Listed Yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink/65">
            Are you a farmer in Telangana? Register your farm to connect directly with buyers across the state.
          </p>
          <Link
            href="/register?role=farmer"
            className="mt-5 inline-block rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
          >
            Register as a Farmer
          </Link>
        </div>
      )}
    </div>
  );
}
