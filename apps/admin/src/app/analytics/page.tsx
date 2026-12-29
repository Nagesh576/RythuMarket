'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getAdminSupabase } from '@/lib/supabase/client';

const PIE_COLORS = ['#166534', '#10B981', '#F59E0B', '#0284C7', '#6366F1'];

export default function AnalyticsPage() {
  const [paymentDist, setPaymentDist] = useState<{ name: string; value: number }[]>([]);
  const [categoryDist, setCategoryDist] = useState<{ name: string; count: number }[]>([]);
  const [orderStatusDist, setOrderStatusDist] = useState<{ status: string; count: number }[]>([]);

  useEffect(() => {
    async function load() {
      const supabase = getAdminSupabase();
      if (!supabase) return;
      const [{ data: orders }, { data: products }] = await Promise.all([
        supabase.from('orders').select('payment_method, status'),
        supabase.from('products').select('category:categories(name)'),
      ]);

      const payMap = new Map<string, number>();
      const stMap = new Map<string, number>();
      for (const o of orders ?? []) {
        const pm = String(o.payment_method ?? 'other').toUpperCase();
        payMap.set(pm, (payMap.get(pm) ?? 0) + 1);
        const st = String(o.status ?? 'order_placed').replace(/_/g, ' ');
        stMap.set(st, (stMap.get(st) ?? 0) + 1);
      }

      const catMap = new Map<string, number>();
      for (const p of (products ?? []) as unknown as { category?: { name: string } | { name: string }[] }[]) {
        const name = Array.isArray(p.category) ? p.category[0]?.name : p.category?.name;
        if (name) catMap.set(name, (catMap.get(name) ?? 0) + 1);
      }

      setPaymentDist(Array.from(payMap.entries()).map(([name, value]) => ({ name, value })));
      setOrderStatusDist(Array.from(stMap.entries()).map(([status, count]) => ({ status, count })));
      setCategoryDist(Array.from(catMap.entries()).map(([name, count]) => ({ name, count })));
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          Platform Analytics
        </h1>
        <p className="text-xs text-gray-500">
          Real-time breakdowns across payment methods, order fulfillment, and produce categories
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <h2 className="font-heading text-base font-bold">Payment Method Split</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentDist} dataKey="value" nameKey="name" outerRadius={90} label>
                  {paymentDist.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <h2 className="font-heading text-base font-bold">Order Status Funnel</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderStatusDist}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="status" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm lg:col-span-2 dark:border-white/10 dark:bg-[#102117]">
          <h2 className="font-heading text-base font-bold">Category Supply Distribution</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryDist}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
