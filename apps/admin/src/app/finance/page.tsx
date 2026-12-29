'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { formatINR } from '@rythumarket/shared';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

function FinanceAdminContent() {
  const searchParams = useSearchParams();
  const { user, toast } = useAdmin();
  const [tab, setTab] = useState(searchParams.get('tab') ?? 'payments');
  const [payments, setPayments] = useState<
    { id: string; provider: string; method: string; amount: number; status: string; created_at: string }[]
  >([]);
  const [commissionRate, setCommissionRate] = useState('2.5');
  const [freeThreshold, setFreeThreshold] = useState('1000');

  const loadFinance = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [{ data: pay }, { data: comm }] = await Promise.all([
      supabase
        .from('payments')
        .select('id, provider, method, amount, status, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('app_settings').select('value').eq('key', 'platform_commission').maybeSingle(),
    ]);
    setPayments((pay ?? []) as typeof payments);
    if (comm?.value?.rate !== undefined) setCommissionRate(String(comm.value.rate));
  }, []);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const saveCommissionRules = async () => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    const rate = Number(commissionRate);
    await Promise.all([
      supabase
        .from('app_settings')
        .upsert({ key: 'platform_commission', value: { rate, currency: 'INR' } }),
      supabase
        .from('site_settings')
        .update({
          draft_value: { commissionPercent: rate, freeDeliveryThreshold: Number(freeThreshold) },
          published_value: { commissionPercent: rate, freeDeliveryThreshold: Number(freeThreshold) },
          status: 'published',
          updated_by: user.id,
        })
        .eq('key', 'business_rules'),
    ]);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'update_commission_settings',
      entityType: 'app_settings',
      updatedValue: { rate, freeDeliveryThreshold: Number(freeThreshold) },
      reason: 'Prospective commission rate update (historical orders preserved)',
    });
    toast(`Platform commission updated prospectively to ${rate}%.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          Payments, Settlements &amp; Commission Control
        </h1>
        <p className="text-xs text-gray-500">
          Verified Razorpay &amp; COD ledger. Online payment statuses can only be captured via server-side signature verification.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'payments', label: `Transactions (${payments.length})` },
          { id: 'commissions', label: 'Commission & Fee Rules' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === t.id ? 'bg-forest text-white' : 'border border-forest/15 bg-white text-gray-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'commissions' ? (
        <div className="max-w-xl rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:bg-[#102117]">
          <h2 className="font-heading text-base font-bold">Prospective Financial Rules</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold">Platform Commission (%)</label>
              <input
                type="number"
                step="0.25"
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-bold">Free Delivery Threshold (₹)</label>
              <input
                type="number"
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm font-bold"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={saveCommissionRules}
            className="mt-5 rounded-xl bg-forest px-5 py-2.5 text-xs font-bold text-white"
          >
            Save Financial Rules
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 uppercase font-bold">{p.provider}</td>
                  <td className="px-4 py-3 uppercase">{p.method}</td>
                  <td className="px-4 py-3 font-bold text-forest">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3 capitalize">{p.status}</td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(p.created_at).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function FinanceAdminPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading Finance...</div>}>
      <FinanceAdminContent />
    </Suspense>
  );
}
