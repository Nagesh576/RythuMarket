'use client';

import { useMemo, useState } from 'react';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { TELANGANA_DISTRICTS, findNearestDistrict } from '@rythumarket/shared';
import { useApp } from '@/components/providers/AppProviders';

interface DistrictSelectorProps {
  value: string;
  onChange: (slug: string) => void;
  showAllOption?: boolean;
  className?: string;
}

export function DistrictSelector({
  value,
  onChange,
  showAllOption = true,
  className = '',
}: DistrictSelectorProps) {
  const { language, t } = useApp();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TELANGANA_DISTRICTS;
    return TELANGANA_DISTRICTS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.name_te.includes(q) ||
        d.headquarters.toLowerCase().includes(q)
    );
  }, [query]);

  const activeDistrict = TELANGANA_DISTRICTS.find((d) => d.slug === value);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestDistrict(pos.coords.latitude, pos.coords.longitude);
        onChange(nearest.slug);
        setLocating(false);
        setOpen(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-sm font-medium text-ink shadow-sm transition hover:border-forest dark:border-forest-light/20 dark:bg-[#102117] dark:text-white"
        >
          <span className="flex items-center gap-2 truncate">
            <MapPin className="h-4 w-4 shrink-0 text-forest" />
            <span className="truncate">
              {activeDistrict
                ? language === 'te'
                  ? `${activeDistrict.name_te} (${activeDistrict.name})`
                  : activeDistrict.name
                : t.actions.selectDistrict}
            </span>
          </span>
          <span className="text-xs text-ink/50">33</span>
        </button>

        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={locating}
          title={t.actions.detectLocation}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-forest/20 bg-forest-soft/60 p-2.5 text-forest-dark transition hover:bg-forest-soft disabled:opacity-50 dark:bg-forest/30 dark:text-forest-soft"
        >
          <LocateFixed className={`h-4 w-4 ${locating ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-2 rounded-2xl border border-forest/15 bg-white p-2 shadow-xl dark:border-forest-light/20 dark:bg-[#102117]">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all 33 Telangana districts..."
              className="w-full rounded-xl border border-forest/15 bg-cream py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
            />
          </div>
          <div className="max-h-64 overflow-y-auto">
            {showAllOption && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition hover:bg-forest-soft/60 ${
                  !value ? 'bg-forest-soft font-semibold text-forest-dark' : ''
                }`}
              >
                <span>All 33 Telangana Districts</span>
              </button>
            )}
            {filtered.map((d) => (
              <button
                key={d.slug}
                type="button"
                onClick={() => {
                  onChange(d.slug);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition hover:bg-forest-soft/60 dark:hover:bg-forest/25 ${
                  value === d.slug
                    ? 'bg-forest-soft font-semibold text-forest-dark dark:bg-forest/40 dark:text-white'
                    : ''
                }`}
              >
                <span>{language === 'te' ? d.name_te : d.name}</span>
                <span className="text-xs text-ink/50 dark:text-gray-400">
                  {language === 'te' ? d.name : d.name_te}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
