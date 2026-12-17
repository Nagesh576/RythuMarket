'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Sprout, TrendingUp } from 'lucide-react';
import type { MarketPrice, Product } from '@rythumarket/types';
import { formatINR } from '@rythumarket/shared';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { DistrictSelector } from '@/components/ui/DistrictSelector';

export default function MarketPricesPage() {
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [farmerProducts, setFarmerProducts] = useState<Product[]>([]);
  const [districtSlug, setDistrictSlug] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [{ data: mandiData }, { data: prodData }] = await Promise.all([
        supabase
          .from('market_prices')
          .select('*, district:districts(*)')
          .order('price_date', { ascending: false })
          .limit(100),
        supabase
          .from('products')
          .select('*, district:districts(*), category:categories(*), farmer:farmer_profiles(farm_name)')
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      let list = (mandiData ?? []) as MarketPrice[];
      let prods = (prodData ?? []) as Product[];
      if (districtSlug) {
        list = list.filter((item) => item.district?.slug === districtSlug);
        prods = prods.filter((item) => item.district?.slug === districtSlug);
      }
      setPrices(list);
      setFarmerProducts(prods);
      setLoading(false);
    }
    load();
  }, [districtSlug]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-soft px-3.5 py-1 text-xs font-bold text-amber-900">
            <TrendingUp className="h-3.5 w-3.5" /> Official Government Mandi vs. Direct Farmer Prices
          </span>
          <h1 className="mt-3 font-heading text-3xl font-bold text-forest-dark dark:text-white">
            Telangana Agricultural Market Prices
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink/65 dark:text-gray-400">
            Compare official AGMARKNET / Government mandi benchmark rates with transparent direct farmer-listed selling prices on RythuMarket.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <DistrictSelector value={districtSlug} onChange={setDistrictSlug} />
        </div>
      </div>

      {/* Section 1: Official AGMARKNET Mandi Prices */}
      <section className="mt-10">
        <h2 className="font-heading text-xl font-bold text-forest-dark dark:text-white">
          1. Official Government Mandi Prices (AGMARKNET)
        </h2>

        {loading ? (
          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-forest-soft/40" />
        ) : prices.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-card dark:bg-[#102117]">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest-soft/70 text-xs font-bold uppercase text-forest-dark">
                <tr>
                  <th className="px-4 py-3.5">Crop</th>
                  <th className="px-4 py-3.5">Mandi</th>
                  <th className="px-4 py-3.5">District</th>
                  <th className="px-4 py-3.5">Min Price</th>
                  <th className="px-4 py-3.5">Max Price</th>
                  <th className="px-4 py-3.5">Modal Price</th>
                  <th className="px-4 py-3.5">Unit</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-4 py-3.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {prices.map((row) => (
                  <tr key={row.id} className="hover:bg-forest-soft/20">
                    <td className="px-4 py-3 font-semibold">{row.crop_name}</td>
                    <td className="px-4 py-3">{row.mandi_name}</td>
                    <td className="px-4 py-3">{row.district?.name ?? 'Telangana'}</td>
                    <td className="px-4 py-3">{formatINR(row.min_price)}</td>
                    <td className="px-4 py-3">{formatINR(row.max_price)}</td>
                    <td className="px-4 py-3 font-bold text-forest">{formatINR(row.modal_price)}</td>
                    <td className="px-4 py-3">{row.unit}</td>
                    <td className="px-4 py-3 text-xs">{row.price_date}</td>
                    <td className="px-4 py-3 text-xs text-ink/65">{row.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-4 rounded-3xl border border-amber-200 bg-harvest-soft/40 p-6 dark:border-amber-800/40 dark:bg-amber-950/20">
            <AlertCircle className="h-6 w-6 shrink-0 text-harvest" />
            <div>
              <h3 className="font-heading text-base font-bold text-ink dark:text-amber-100">
                Live Government Mandi Data Currently Unavailable
              </h3>
              <p className="mt-1 text-sm text-ink/75 dark:text-amber-100/80">
                RythuMarket does not display fabricated mandi prices. Add your free <code className="rounded bg-white/70 px-1.5 py-0.5 text-xs">DATA_GOV_IN_API_KEY</code> in Supabase Edge Function secrets and run <code className="rounded bg-white/70 px-1.5 py-0.5 text-xs">sync-market-prices</code> to ingest official daily AGMARKNET Telangana prices.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Direct Farmer Selling Prices (Live from RythuMarket DB) */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-forest-dark dark:text-white">
              <Sprout className="h-5 w-5 text-forest" /> 2. Direct Farmer Selling Prices on RythuMarket
            </h2>
            <p className="mt-1 text-xs text-ink/65 dark:text-gray-400">
              Live prices set directly by Telangana farmers — clearly separated from government mandi benchmark rates.
            </p>
          </div>
          <Link href="/marketplace" className="text-sm font-bold text-forest hover:underline">
            Shop All Produce →
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-forest-soft/40" />
        ) : farmerProducts.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-card dark:bg-[#102117]">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest-soft/70 text-xs font-bold uppercase text-forest-dark">
                <tr>
                  <th className="px-4 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">District</th>
                  <th className="px-4 py-3.5">Farmer / Farm</th>
                  <th className="px-4 py-3.5">Direct Price</th>
                  <th className="px-4 py-3.5">Available Stock</th>
                  <th className="px-4 py-3.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {farmerProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-forest-soft/20">
                    <td className="px-4 py-3 font-semibold">{p.name}</td>
                    <td className="px-4 py-3 text-xs">{p.category?.name ?? 'Produce'}</td>
                    <td className="px-4 py-3">{p.district?.name ?? 'Telangana'}</td>
                    <td className="px-4 py-3 text-xs">{p.farmer?.farm_name ?? 'Telangana Farmer'}</td>
                    <td className="px-4 py-3 font-bold text-forest">
                      {formatINR(p.price)} / {p.unit}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {p.available_quantity} {p.unit}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/products/${p.id}`}
                        className="rounded-lg bg-forest px-3 py-1.5 text-xs font-bold text-white hover:bg-forest-dark"
                      >
                        Buy Direct
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-ink/60">No active farmer listings in the selected district yet.</p>
        )}
      </section>
    </div>
  );
}
