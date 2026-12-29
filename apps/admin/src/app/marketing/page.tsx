'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Megaphone, Plus } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

function MarketingAdminContent() {
  const searchParams = useSearchParams();
  const { user, toast } = useAdmin();
  const [tab, setTab] = useState(searchParams.get('tab') ?? 'coupons');
  const [coupons, setCoupons] = useState<
    { id: string; code: string; discount_type: string; discount_value: number; used_count: number; is_active: boolean }[]
  >([]);
  const [announcements, setAnnouncements] = useState<
    { id: string; title: string; message: string; channel: string; severity: string; is_active: boolean }[]
  >([]);
  const [subscribers, setSubscribers] = useState<{ id: string; email: string; created_at: string }[]>([]);

  // New coupon form
  const [code, setCode] = useState('');
  const [discountValue, setDiscountValue] = useState('10');

  // New announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annChannel, setAnnChannel] = useState<'all' | 'web' | 'mobile'>('all');

  const loadData = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [{ data: c }, { data: a }, { data: s }] = await Promise.all([
      supabase.from('coupons').select('id, code, discount_type, discount_value, used_count, is_active').order('created_at', { ascending: false }),
      supabase.from('announcements').select('id, title, message, channel, severity, is_active').order('created_at', { ascending: false }),
      supabase.from('newsletter_subscribers').select('id, email, created_at').order('created_at', { ascending: false }),
    ]);
    setCoupons((c ?? []) as typeof coupons);
    setAnnouncements((a ?? []) as typeof announcements);
    setSubscribers((s ?? []) as typeof subscribers);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getAdminSupabase();
    if (!supabase || !user || !code.trim()) return;
    const { error } = await supabase.from('coupons').insert({
      code: code.trim().toUpperCase(),
      discount_type: 'percentage',
      discount_value: Number(discountValue) || 10,
      min_order_amount: 100,
      is_active: true,
    });
    if (error) {
      toast(error.message, 'error');
      return;
    }
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'create_coupon',
      entityType: 'coupons',
      updatedValue: { code: code.trim().toUpperCase(), discount_value: Number(discountValue) },
    });
    setCode('');
    toast('Coupon created!');
    await loadData();
  };

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getAdminSupabase();
    if (!supabase || !user || !annTitle.trim() || !annMessage.trim()) return;
    await supabase.from('announcements').insert({
      title: annTitle.trim(),
      message: annMessage.trim(),
      channel: annChannel,
      severity: 'info',
      is_active: true,
      created_by: user.id,
    });
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'publish_announcement',
      entityType: 'announcements',
      updatedValue: { title: annTitle.trim(), channel: annChannel },
    });
    setAnnTitle('');
    setAnnMessage('');
    toast('Announcement published live across selected channels!');
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          <Megaphone className="h-6 w-6 text-forest" /> Marketing, Coupons &amp; Announcements
        </h1>
        <p className="text-xs text-gray-500">
          Launch discount coupons, real-time web/mobile announcements, and manage newsletter subscribers
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'coupons', label: `Coupons (${coupons.length})` },
          { id: 'announcements', label: `Announcements (${announcements.length})` },
          { id: 'newsletter', label: `Newsletter (${subscribers.length})` },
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

      {tab === 'coupons' && (
        <div className="space-y-4">
          <form onSubmit={createCoupon} className="flex flex-wrap items-end gap-3 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm dark:bg-[#102117]">
            <div>
              <label className="text-xs font-bold">Coupon Code</label>
              <input
                required
                placeholder="RYTHU10"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 block rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-mono uppercase"
              />
            </div>
            <div>
              <label className="text-xs font-bold">Discount (%)</label>
              <input
                type="number"
                min="1"
                max="80"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="mt-1 block w-28 rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
              />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white">
              <Plus className="h-4 w-4" /> Create Coupon
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
            <table className="w-full text-left text-xs">
              <thead className="bg-forest-soft/60 uppercase text-forest-dark">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Redemptions</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-mono font-bold text-forest">{c.code}</td>
                    <td className="px-4 py-3">{c.discount_value}%</td>
                    <td className="px-4 py-3">{c.used_count}</td>
                    <td className="px-4 py-3">{c.is_active ? 'Active' : 'Disabled'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="space-y-4">
          <form onSubmit={createAnnouncement} className="grid gap-3 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm sm:grid-cols-12 dark:bg-[#102117]">
            <input
              required
              placeholder="Announcement Title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs sm:col-span-4"
            />
            <input
              required
              placeholder="Announcement Message (appears live on website & mobile)"
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs sm:col-span-5"
            />
            <select
              value={annChannel}
              onChange={(e) => setAnnChannel(e.target.value as typeof annChannel)}
              className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs sm:col-span-1"
            >
              <option value="all">All</option>
              <option value="web">Web</option>
              <option value="mobile">Mobile</option>
            </select>
            <button type="submit" className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white sm:col-span-2">
              Publish Live
            </button>
          </form>

          <div className="space-y-2.5">
            {announcements.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-2xl border border-forest/10 bg-white p-4 text-xs dark:bg-[#102117]">
                <div>
                  <p className="font-bold text-forest-dark">{a.title}</p>
                  <p className="mt-0.5 text-gray-600">{a.message}</p>
                </div>
                <span className="rounded-full bg-forest-soft px-2.5 py-0.5 font-bold uppercase text-forest-dark">
                  {a.channel}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'newsletter' && (
        <div className="rounded-2xl border border-forest/10 bg-white p-5 text-xs shadow-sm dark:bg-[#102117]">
          {subscribers.length === 0 ? (
            <p className="text-gray-500">No newsletter subscribers yet.</p>
          ) : (
            <ul className="divide-y divide-forest/10">
              {subscribers.map((s) => (
                <li key={s.id} className="flex justify-between py-2.5">
                  <span className="font-semibold">{s.email}</span>
                  <span className="text-gray-400">
                    {new Date(s.created_at).toLocaleDateString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function MarketingAdminPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading Marketing...</div>}>
      <MarketingAdminContent />
    </Suspense>
  );
}
