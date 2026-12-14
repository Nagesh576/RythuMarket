'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { TELANGANA_DISTRICTS, findNearestDistrict } from '@rythumarket/shared';
import { useApp } from '@/components/providers/AppProviders';

const REGIONS = ['All', 'North', 'Central', 'South', 'East', 'West'] as const;

export default function ExploreTelanganaPage() {
  const { language } = useApp();
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState<(typeof REGIONS)[number]>('All');
  const [detectedSlug, setDetectedSlug] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TELANGANA_DISTRICTS.filter((d) => {
      const matchRegion = region === 'All' || d.region === region;
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.name_te.includes(q) ||
        d.headquarters.toLowerCase().includes(q);
      return matchRegion && matchSearch;
    });
  }, [search, region]);

  const detectMyDistrict = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const nearest = findNearestDistrict(pos.coords.latitude, pos.coords.longitude);
      setDetectedSlug(nearest.slug);
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-soft px-3.5 py-1 text-xs font-bold text-forest-dark">
            <MapPin className="h-3.5 w-3.5" /> India • Telangana • All 33 Districts Preloaded
          </span>
          <h1 className="mt-3 font-heading text-3xl font-bold text-forest-dark sm:text-4xl dark:text-white">
            Explore Telangana Marketplace
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink/70 dark:text-gray-300">
            Select any of Telangana&apos;s 33 districts to browse local farmers, fresh seasonal harvests, and district delivery availability.
          </p>
        </div>

        <button
          type="button"
          onClick={detectMyDistrict}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white shadow-soft hover:bg-forest-dark"
        >
          <LocateFixed className="h-4 w-4" /> Detect My District
        </button>
      </div>

      {detectedSlug && (
        <div className="mt-5 flex items-center justify-between rounded-2xl border border-forest/20 bg-forest-soft/60 px-5 py-3 text-sm">
          <span>
            Nearest Telangana district detected:{' '}
            <strong className="text-forest-dark">
              {TELANGANA_DISTRICTS.find((d) => d.slug === detectedSlug)?.name}
            </strong>
          </span>
          <Link
            href={`/explore-telangana/${detectedSlug}`}
            className="font-bold text-forest underline"
          >
            Open District Marketplace →
          </Link>
        </div>
      )}

      {/* Interactive Telangana District Coordinate Plot + Filters */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/15 bg-white p-4 shadow-sm dark:bg-[#102117]">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search district in English or తెలుగు..."
            className="w-full rounded-xl border border-forest/15 bg-cream py-2.5 pl-10 pr-4 text-sm outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                region === r
                  ? 'bg-forest text-white'
                  : 'bg-forest-soft/50 text-forest-dark hover:bg-forest-soft'
              }`}
            >
              {r} Telangana
            </button>
          ))}
        </div>
      </div>

      {/* All 33 Districts Grid */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {filtered.map((district, idx) => (
          <Link
            key={district.slug}
            href={`/explore-telangana/${district.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-forest/15 bg-white p-5 shadow-card transition hover:-translate-y-1 hover:border-forest hover:shadow-soft dark:border-forest-light/15 dark:bg-[#102117]"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-ink/50">
                <span className="font-mono font-semibold text-forest">{district.code}</span>
                <span>#{idx + 1} • {district.region}</span>
              </div>
              <h2 className="mt-2 font-heading text-lg font-bold text-forest-dark group-hover:text-forest dark:text-white">
                {language === 'te' ? district.name_te : district.name}
              </h2>
              <p className="text-xs font-medium text-ink/60 dark:text-gray-400">
                {language === 'te' ? district.name : district.name_te}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-3 text-xs text-ink/65 dark:text-gray-400">
              <span>HQ: {district.headquarters}</span>
              <span className="font-semibold text-forest group-hover:translate-x-0.5 transition">
                Explore →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
