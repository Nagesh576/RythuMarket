'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Filter, Search, SlidersHorizontal, Sprout } from 'lucide-react';
import type { Product } from '@rythumarket/types';
import { DEFAULT_CATEGORIES } from '@rythumarket/shared';
import { subscribeToProductChanges } from '@rythumarket/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { DistrictSelector } from '@/components/ui/DistrictSelector';

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const { language, t } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [categorySlug, setCategorySlug] = useState(searchParams.get('category') ?? '');
  const [districtSlug, setDistrictSlug] = useState(searchParams.get('district') ?? '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(true);
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'price_desc' | 'rating'>('latest');

  const loadProducts = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setProducts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    let query = supabase
      .from('products')
      .select(
        `*, images:product_images(*), category:categories(*), district:districts(*), farmer:farmer_profiles(*, profile:profiles(id, full_name, avatar_url))`
      )
      .eq('status', 'active');

    if (search.trim()) {
      query = query.ilike('name', `%${search.trim()}%`);
    }
    if (minPrice) query = query.gte('price', Number(minPrice));
    if (maxPrice) query = query.lte('price', Number(maxPrice));
    if (organicOnly) query = query.eq('organic_certified', true);
    if (inStockOnly) query = query.gt('available_quantity', 0);

    if (sortBy === 'price_asc') query = query.order('price', { ascending: true });
    else if (sortBy === 'price_desc') query = query.order('price', { ascending: false });
    else if (sortBy === 'rating') query = query.order('rating_avg', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    const { data } = await query.limit(48);
    let list = (data ?? []) as Product[];

    if (categorySlug) {
      list = list.filter((p) => p.category?.slug === categorySlug);
    }
    if (districtSlug) {
      list = list.filter((p) => p.district?.slug === districtSlug);
    }
    if (verifiedOnly) {
      list = list.filter((p) => p.farmer?.verification_status === 'verified');
    }

    setProducts(list);
    setLoading(false);
  }, [search, categorySlug, districtSlug, minPrice, maxPrice, verifiedOnly, organicOnly, inStockOnly, sortBy]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Real-time synchronization with mobile app & farmer dashboard
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const channel = subscribeToProductChanges(supabase, () => {
      loadProducts();
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadProducts]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
            {t.nav.marketplace}
          </h1>
          <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
            Fresh agricultural produce listed directly by farmers across all 33 districts of Telangana
          </p>
        </div>

        <div className="w-full sm:w-80">
          <DistrictSelector value={districtSlug} onChange={setDistrictSlug} />
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-forest/15 bg-white p-4 shadow-sm md:grid-cols-12 dark:border-forest-light/15 dark:bg-[#102117]">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.actions.searchProducts}
            className="w-full rounded-xl border border-forest/15 bg-cream py-2.5 pl-10 pr-4 text-sm text-ink outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="w-full rounded-xl border border-forest/15 bg-cream px-3.5 py-2.5 text-sm text-ink outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
          >
            <option value="">All 15 Categories</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {language === 'te' ? `${c.name_te} (${c.name})` : c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 md:col-span-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min ₹"
            className="w-full rounded-xl border border-forest/15 bg-cream px-3 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="w-full rounded-xl border border-forest/15 bg-cream px-3 py-2.5 text-sm outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-full rounded-xl border border-forest/15 bg-cream px-3 py-2.5 text-sm text-ink outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
          >
            <option value="latest">Latest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium md:col-span-12">
          <span className="inline-flex items-center gap-1.5 text-ink/60">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Quick Filters:
          </span>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="rounded text-forest"
            />
            Verified Farmers Only
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={organicOnly}
              onChange={(e) => setOrganicOnly(e.target.checked)}
              className="rounded text-forest"
            />
            Certified Organic
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded text-forest"
            />
            In Stock Only
          </label>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl bg-forest-soft/40 dark:bg-forest/15"
            />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-forest/25 bg-white p-12 text-center dark:bg-[#102117]">
          <Filter className="mx-auto h-10 w-10 text-forest/70" />
          <h2 className="mt-3 font-heading text-lg font-bold text-ink dark:text-white">
            No matching products found
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink/65 dark:text-gray-400">
            Try clearing your filters or selecting another Telangana district. Farmers can publish new crops directly from their dashboard or the mobile app.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategorySlug('');
              setDistrictSlug('');
              setMinPrice('');
              setMaxPrice('');
              setVerifiedOnly(false);
              setOrganicOnly(false);
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
          >
            <Sprout className="h-4 w-4" /> Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12">Loading marketplace...</div>}>
      <MarketplaceContent />
    </Suspense>
  );
}
