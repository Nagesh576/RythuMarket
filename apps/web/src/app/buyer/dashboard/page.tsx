'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, MessageSquare, Package, ShoppingBag } from 'lucide-react';
import type { Order } from '@rythumarket/types';
import { formatINR } from '@rythumarket/shared';
import { subscribeToOrderUpdates } from '@rythumarket/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

export default function BuyerDashboardPage() {
  const { user, profile, notifications, markNotificationRead, t } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('orders')
      .select('*, farmer_orders(*, items:order_items(*), farmer:farmer_profiles(farm_name))')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false });
    setOrders((data ?? []) as Order[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const channel = subscribeToOrderUpdates(supabase, user.id, 'buyer', () => {
      loadOrders();
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, loadOrders]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
            Welcome, {profile?.full_name || 'Buyer'}
          </h1>
          <p className="mt-1 text-sm text-ink/65">
            Track real-time orders, chat with farmers, and manage your Telangana deliveries
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/messages"
            className="inline-flex items-center gap-2 rounded-full border border-forest/25 bg-white px-5 py-2.5 text-sm font-semibold text-forest-dark hover:bg-forest-soft"
          >
            <MessageSquare className="h-4 w-4" /> Farmer Messages
          </Link>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-dark"
          >
            <ShoppingBag className="h-4 w-4" /> Shop Fresh
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Orders List */}
        <section className="space-y-4 lg:col-span-8">
          <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-forest-dark dark:text-white">
            <Package className="h-5 w-5 text-forest" /> My Orders ({orders.length})
          </h2>

          {loading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-forest-soft/40" />
          ) : orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-forest/25 bg-white p-10 text-center dark:bg-[#102117]">
              <p className="text-sm text-ink/65">{t.emptyStates.noOrders}</p>
              <Link
                href="/marketplace"
                className="mt-4 inline-block rounded-full bg-forest px-5 py-2 text-xs font-bold text-white"
              >
                Explore Marketplace
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-forest/15 bg-white p-5 shadow-card dark:bg-[#102117]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/10 pb-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-forest-dark">
                      {order.order_number}
                    </p>
                    <p className="text-xs text-ink/55">
                      {new Date(order.created_at).toLocaleString('en-IN')} • {order.payment_method.toUpperCase()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-heading text-lg font-bold text-forest">
                      {formatINR(order.total_amount)}
                    </p>
                    <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-[11px] font-bold capitalize text-forest-dark">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {/* Per-Farmer Suborder Breakdown */}
                <div className="mt-3 space-y-2.5">
                  {(order.farmer_orders ?? []).map((fo) => (
                    <div
                      key={fo.id}
                      className="rounded-xl bg-cream p-3 text-xs dark:bg-[#0b1610]"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>Farm: {fo.farmer?.farm_name ?? 'Telangana Farmer'}</span>
                        <span className="capitalize text-forest">{fo.status.replace(/_/g, ' ')}</span>
                      </div>
                      <p className="mt-1 text-ink/70">
                        {(fo.items ?? [])
                          .map((i) => `${i.product_name_snapshot} (${i.quantity} ${i.unit_snapshot})`)
                          .join(' • ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>

        {/* Real-Time Notifications */}
        <aside className="lg:col-span-4">
          <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card dark:bg-[#102117]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold">
              <Bell className="h-4 w-4 text-forest" /> Notifications ({notifications.length})
            </h2>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-xs text-ink/60">No notifications yet.</p>
              ) : (
                notifications.slice(0, 10).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                      n.is_read
                        ? 'border-forest/10 bg-white dark:bg-[#0b1610]'
                        : 'border-forest/30 bg-forest-soft/40'
                    }`}
                  >
                    <p className="font-bold text-forest-dark">{n.title}</p>
                    <p className="mt-0.5 text-ink/70">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
