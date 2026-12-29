'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { formatINR } from '@rythumarket/shared';
import { getAdminSupabase } from '@/lib/supabase/client';
import { useAdmin } from '@/components/providers/AdminProvider';

export default function MarketPricesAdminPage() {
  const { toast } = useAdmin();
  const [prices, setPrices] = useState<
    { id: string; crop_name: string; mandi_name: string; min_price: number; max_price: number; modal_price: number; price_date: string; source: string }[]
  >([]);
  const [syncing, setSyncing] = useState(false);

  const loadPrices = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const { data } = await supabase
      .from('market_prices')
      .select('id, crop_name, mandi_name, min_price, max_price, modal_price, price_date, source')
      .order('price_date', { ascending: false })
      .limit(100);
    setPrices((data ?? []) as typeof prices);
  }, []);

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const triggerSync = async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    setSyncing(true);
    const { data, error } = await supabase.functions.invoke('sync-market-prices');
    setSyncing(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(data?.available ? `Synced ${data.synced} official AGMARKNET records!` : data?.message ?? 'API key not configured.', data?.available ? 'success' : 'info');
    await loadPrices();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
            <TrendingUp className="h-6 w-6 text-forest" /> AGMARKNET Market Price Management
          </h1>
          <p className="text-xs text-gray-500">
            Synchronize official Telangana mandi benchmark prices via protected Edge Function secrets
          </p>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={triggerSync}
          className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white hover:bg-forest-dark disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing AGMARKNET...' : 'Sync Official Prices Now'}
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
        <table className="w-full text-left text-xs">
          <thead className="bg-forest-soft/60 uppercase text-forest-dark">
            <tr>
              <th className="px-4 py-3">Crop</th>
              <th className="px-4 py-3">Mandi</th>
              <th className="px-4 py-3">Min</th>
              <th className="px-4 py-3">Max</th>
              <th className="px-4 py-3">Modal</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {prices.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  No official AGMARKNET prices synced yet. Configure DATA_GOV_IN_API_KEY in Supabase Edge Function secrets and click Sync.
                </td>
              </tr>
            ) : (
              prices.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-bold">{p.crop_name}</td>
                  <td className="px-4 py-3">{p.mandi_name}</td>
                  <td className="px-4 py-3">{formatINR(p.min_price)}</td>
                  <td className="px-4 py-3">{formatINR(p.max_price)}</td>
                  <td className="px-4 py-3 font-bold text-forest">{formatINR(p.modal_price)}</td>
                  <td className="px-4 py-3">{p.price_date}</td>
                  <td className="px-4 py-3">{p.source}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
