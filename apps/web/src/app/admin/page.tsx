'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Download,
  Package,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FarmerVerification, Order, Product, VerificationStatus } from '@rythumarket/types';
import { formatINR } from '@rythumarket/shared';
import { STORAGE_BUCKETS } from '@rythumarket/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

interface AdminStats {
  totalUsers: number;
  totalFarmers: number;
  totalBuyers: number;
  totalDeliveryPartners: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
}

export default function AdminDashboardPage() {
  const { roles, loadingAuth } = useApp();
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalFarmers: 0,
    totalBuyers: 0,
    totalDeliveryPartners: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  const [verifications, setVerifications] = useState<
    (FarmerVerification & { farmer?: { farm_name: string } })[]
  >([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [commissionRate, setCommissionRate] = useState('2.5');
  const [districtChart, setDistrictChart] = useState<{ district: string; products: number }[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const [
      usersRes,
      farmersRes,
      buyersRes,
      deliveryRes,
      productsRes,
      ordersRes,
      verifRes,
      commRes,
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('farmer_profiles').select('id', { count: 'exact', head: true }),
      supabase.from('buyer_profiles').select('id', { count: 'exact', head: true }),
      supabase.from('delivery_partner_profiles').select('id', { count: 'exact', head: true }),
      supabase
        .from('products')
        .select('*, district:districts(name), farmer:farmer_profiles(farm_name)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(50),
      supabase
        .from('farmer_verifications')
        .select('*, farmer:farmer_profiles(farm_name)')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase.from('app_settings').select('value').eq('key', 'platform_commission').maybeSingle(),
    ]);

    const orderList = (ordersRes.data ?? []) as Order[];
    const prodList = (productsRes.data ?? []) as Product[];
    const revenue = orderList
      .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((sum, o) => sum + Number(o.total_amount), 0);

    setStats({
      totalUsers: usersRes.count ?? 0,
      totalFarmers: farmersRes.count ?? 0,
      totalBuyers: buyersRes.count ?? 0,
      totalDeliveryPartners: deliveryRes.count ?? 0,
      totalProducts: prodList.length,
      totalOrders: orderList.length,
      totalRevenue: revenue,
    });
    setOrders(orderList);
    setProducts(prodList);
    setVerifications((verifRes.data ?? []) as typeof verifications);

    if (commRes.data?.value?.rate !== undefined) {
      setCommissionRate(String(commRes.data.value.rate));
    }

    // District-wise analytics from real products
    const distCounts = new Map<string, number>();
    for (const p of prodList) {
      const name = p.district?.name ?? 'Unknown';
      distCounts.set(name, (distCounts.get(name) ?? 0) + 1);
    }
    setDistrictChart(
      Array.from(distCounts.entries())
        .map(([district, count]) => ({ district, products: count }))
        .slice(0, 10)
    );
  }, []);

  useEffect(() => {
    if (!loadingAuth && roles.includes('admin')) {
      loadAdminData();
    }
  }, [loadingAuth, roles, loadAdminData]);

  const handleReviewVerification = async (
    verifId: string,
    farmerId: string,
    decision: VerificationStatus
  ) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase
      .from('farmer_verifications')
      .update({ status: decision, reviewed_at: new Date().toISOString() })
      .eq('id', verifId);
    await supabase
      .from('farmer_profiles')
      .update({
        verification_status: decision,
        verified_at: decision === 'verified' ? new Date().toISOString() : null,
      })
      .eq('id', farmerId);
    setNotice(`Farmer verification updated to ${decision}.`);
    await loadAdminData();
  };

  const viewPrivateVerificationDoc = async (storagePath: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKETS.VERIFICATION_DOCUMENTS)
      .createSignedUrl(storagePath, 120);
    if (!error && data?.signedUrl) {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const saveCommission = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase
      .from('app_settings')
      .upsert({ key: 'platform_commission', value: { rate: Number(commissionRate), currency: 'INR' } });
    setNotice(`Platform commission updated to ${commissionRate}%.`);
  };

  const exportOrdersCsv = () => {
    const headers = ['Order Number', 'Status', 'Payment Status', 'Total INR', 'Created At'];
    const rows = orders.map((o) => [
      o.order_number,
      o.status,
      o.payment_status,
      String(o.total_amount),
      o.created_at,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rythumarket-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!loadingAuth && !roles.includes('admin')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="mt-3 font-heading text-2xl font-bold">Restricted Administration Area</h1>
        <p className="mt-2 text-sm text-ink/65">
          This dashboard requires an administrator role provisioned through the protected administrative process.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
            RythuMarket Administration
          </h1>
          <p className="mt-1 text-sm text-ink/65">
            Live platform telemetry, farmer verification, moderation, commission settings, and CSV exports
          </p>
        </div>
        <button
          type="button"
          onClick={exportOrdersCsv}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-dark"
        >
          <Download className="h-4 w-4" /> Export Orders CSV
        </button>
      </div>

      {notice && (
        <div className="mt-4 rounded-xl bg-forest-soft px-4 py-2.5 text-xs font-semibold text-forest-dark">
          {notice}
        </div>
      )}

      {/* KPI Row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Users', value: stats.totalUsers, sub: `${stats.totalFarmers} Farmers • ${stats.totalBuyers} Buyers`, icon: Users },
          { label: 'Delivery Partners', value: stats.totalDeliveryPartners, sub: 'Telangana network', icon: BadgeCheck },
          { label: 'Active Products', value: stats.totalProducts, sub: 'Across 33 districts', icon: Package },
          { label: 'Gross Order Volume', value: formatINR(stats.totalRevenue), sub: `${stats.totalOrders} total orders`, icon: TrendingUp },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-forest/15 bg-white p-5 shadow-card dark:bg-[#102117]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink/60">{card.label}</p>
              <card.icon className="h-5 w-5 text-forest" />
            </div>
            <p className="mt-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-ink/55">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Analytics + Commission Settings */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-8 dark:bg-[#102117]">
          <h2 className="font-heading text-lg font-bold">District-Wise Product Distribution</h2>
          {districtChart.length > 0 ? (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={districtChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="district" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="products" fill="#166534" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-6 text-sm text-ink/60">No product distribution data yet.</p>
          )}
        </div>

        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-4 dark:bg-[#102117]">
          <h2 className="font-heading text-lg font-bold">Platform Commission</h2>
          <p className="mt-1 text-xs text-ink/65">
            Applied transparently to farmer suborders inside the server-side checkout transaction.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <input
              type="number"
              step="0.25"
              min="0"
              max="25"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              className="w-28 rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm font-bold"
            />
            <span className="text-sm font-semibold">%</span>
            <button
              type="button"
              onClick={saveCommission}
              className="ml-auto rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
            >
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Farmer Verification Queue */}
      <section className="mt-10">
        <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-forest-dark dark:text-white">
          <ShoppingBag className="h-5 w-5 text-forest" /> Farmer Verification Queue ({verifications.length})
        </h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-card dark:bg-[#102117]">
          <table className="w-full text-left text-sm">
            <thead className="bg-forest-soft/60 text-xs uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Farm</th>
                <th className="px-4 py-3">Document Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Private Doc</th>
                <th className="px-4 py-3">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {verifications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink/60">
                    No verification submissions in queue.
                  </td>
                </tr>
              ) : (
                verifications.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-semibold">{v.farmer?.farm_name ?? v.farmer_id}</td>
                    <td className="px-4 py-3 capitalize">{v.document_type.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 capitalize">{v.status}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => viewPrivateVerificationDoc(v.storage_path)}
                        className="text-xs font-bold text-forest underline"
                      >
                        Signed URL (2m)
                      </button>
                    </td>
                    <td className="px-4 py-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReviewVerification(v.id, v.farmer_id, 'verified')}
                        className="rounded-lg bg-forest px-3 py-1 text-xs font-bold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewVerification(v.id, v.farmer_id, 'rejected')}
                        className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
