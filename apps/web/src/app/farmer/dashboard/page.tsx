'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BadgeCheck,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FarmerOrder, FarmerProfile, OrderStatus, Product } from '@rythumarket/types';
import { formatINR } from '@rythumarket/shared';
import {
  buildSecureUploadPath,
  STORAGE_BUCKETS,
  subscribeToOrderUpdates,
  validateUploadFile,
} from '@rythumarket/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'order_placed',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export default function FarmerDashboardPage() {
  const { user, loadingAuth } = useApp();
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [docType, setDocType] = useState<'aadhaar' | 'pattadar_passbook' | 'land_record' | 'organic_certificate'>('pattadar_passbook');
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    const { data: fp } = await supabase
      .from('farmer_profiles')
      .select('*, district:districts(*)')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!fp) {
      setLoading(false);
      return;
    }
    const typedFp = fp as FarmerProfile;
    setFarmerProfile(typedFp);

    const [{ data: prods }, { data: suborders }] = await Promise.all([
      supabase
        .from('products')
        .select('*, category:categories(*), district:districts(*)')
        .eq('farmer_id', typedFp.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('farmer_orders')
        .select('*, items:order_items(*)')
        .eq('farmer_id', typedFp.id)
        .order('created_at', { ascending: false }),
    ]);

    setProducts((prods ?? []) as Product[]);
    setOrders((suborders ?? []) as FarmerOrder[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!loadingAuth) loadData();
  }, [loadingAuth, loadData]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !farmerProfile) return;
    const channel = subscribeToOrderUpdates(supabase, farmerProfile.id, 'farmer', () => {
      loadData();
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [farmerProfile, loadData]);

  const updateOrderStatus = async (suborderId: string, status: OrderStatus) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.from('farmer_orders').update({ status }).eq('id', suborderId);
    await loadData();
  };

  const toggleProductActive = async (product: Product) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const nextStatus = product.status === 'active' ? 'inactive' : 'active';
    await supabase.from('products').update({ status: nextStatus }).eq('id', product.id);
    await loadData();
  };

  const handleVerificationUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !farmerProfile) return;
    setUploadMsg(null);

    const check = validateUploadFile(file, 'document');
    if (!check.valid) {
      setUploadMsg(check.error ?? 'Invalid file');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const path = buildSecureUploadPath(user.id, farmerProfile.id, file.name);
    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKETS.VERIFICATION_DOCUMENTS)
      .upload(path, file);

    if (upErr) {
      setUploadMsg(upErr.message);
      return;
    }

    const { error: dbErr } = await supabase.from('farmer_verifications').insert({
      farmer_id: farmerProfile.id,
      document_type: docType,
      storage_path: path,
      status: 'pending',
    });

    setUploadMsg(
      dbErr
        ? dbErr.message
        : 'Verification document uploaded securely to private vault. Pending admin review.'
    );
  };

  const stats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + Number(p.available_quantity), 0);
    const pendingOrders = orders.filter((o) =>
      ['order_placed', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery'].includes(
        o.status
      )
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'delivered').length;
    const totalEarnings = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((sum, o) => sum + Number(o.farmer_net_amount), 0);
    const lowStock = products.filter(
      (p) => Number(p.available_quantity) <= Number(p.min_order_quantity) * 3
    );
    return { totalStock, pendingOrders, completedOrders, totalEarnings, lowStock };
  }, [products, orders]);

  const monthlyChartData = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue;
      const month = new Date(o.created_at).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      buckets.set(month, (buckets.get(month) ?? 0) + Number(o.farmer_net_amount));
    }
    return Array.from(buckets.entries()).map(([month, earnings]) => ({ month, earnings }));
  }, [orders]);

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-12">Loading farmer dashboard...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
              Farmer Dashboard
            </h1>
            {farmerProfile?.verification_status === 'verified' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-3 py-1 text-xs font-bold text-forest-dark">
                <BadgeCheck className="h-4 w-4 text-forest" /> Verified Farmer
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
            {farmerProfile?.farm_name ?? 'Your Farm'} • Manage harvest listings, stock, orders, and payouts
          </p>
        </div>

        <Link
          href="/farmer/products/new"
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-bold text-white shadow-soft hover:bg-forest-dark"
        >
          <Plus className="h-4 w-4" /> Add New Product
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Products', value: String(products.length), sub: `${stats.totalStock} units in stock`, icon: Package },
          { label: 'Pending Orders', value: String(stats.pendingOrders), sub: `${orders.length} total suborders`, icon: ShoppingBag },
          { label: 'Completed Orders', value: String(stats.completedOrders), sub: 'Delivered to buyers', icon: ShieldCheck },
          { label: 'Net Farmer Earnings', value: formatINR(stats.totalEarnings), sub: 'After transparent commission', icon: TrendingUp },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-forest/15 bg-white p-5 shadow-card dark:bg-[#102117]"
          >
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

      {/* Low Stock Alerts & Private Verification Upload */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-7 dark:bg-[#102117]">
          <h2 className="font-heading text-lg font-bold text-forest-dark dark:text-white">
            Monthly Sales Analytics
          </h2>
          {monthlyChartData.length > 0 ? (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="earnings"
                    stroke="#166534"
                    fill="#DCFCE7"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-6 text-sm text-ink/60">
              Sales analytics will chart automatically as buyers place orders for your produce.
            </p>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          {/* Farmer Verification Box */}
          <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card dark:bg-[#102117]">
            <h2 className="font-heading text-base font-bold text-forest-dark dark:text-white">
              Farmer Verification ({farmerProfile?.verification_status ?? 'pending'})
            </h2>
            <p className="mt-1 text-xs text-ink/65">
              Upload optional identity, Pattadar passbook, or organic certification documents to a private encrypted Supabase Storage vault.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as typeof docType)}
                className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
              >
                <option value="pattadar_passbook">Pattadar Passbook</option>
                <option value="aadhaar">Aadhaar ID</option>
                <option value="land_record">Land Record</option>
                <option value="organic_certificate">Organic Certificate</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-dark">
                <Upload className="h-3.5 w-3.5" /> Upload Private Doc
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleVerificationUpload}
                  className="hidden"
                />
              </label>
            </div>
            {uploadMsg && <p className="mt-2 text-xs font-medium text-forest">{uploadMsg}</p>}
          </div>

          {/* Low Stock Alerts */}
          <div className="rounded-3xl border border-amber-200 bg-harvest-soft/35 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-harvest" />
              Low Stock Alerts ({stats.lowStock.length})
            </div>
            {stats.lowStock.length === 0 ? (
              <p className="mt-2 text-xs text-amber-900/75">All active listings have healthy stock levels.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-xs text-amber-950">
                {stats.lowStock.map((p) => (
                  <li key={p.id}>
                    {p.name}: <strong>{p.available_quantity} {p.unit}</strong> remaining
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Farmer Orders Table */}
      <section className="mt-10">
        <h2 className="font-heading text-xl font-bold text-forest-dark dark:text-white">
          Incoming Orders ({orders.length})
        </h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-card dark:bg-[#102117]">
          <table className="w-full text-left text-sm">
            <thead className="bg-forest-soft/60 text-xs uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Suborder #</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Net Earnings</th>
                <th className="px-4 py-3">Delivery</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink/60">
                    No incoming orders yet.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {order.suborder_number}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {(order.items ?? [])
                        .map((i) => `${i.product_name_snapshot} × ${i.quantity}`)
                        .join(', ')}
                    </td>
                    <td className="px-4 py-3 font-semibold text-forest">
                      {formatINR(order.farmer_net_amount)}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize">
                      {order.delivery_method.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="rounded-lg border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-semibold"
                      >
                        {ORDER_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Farmer Products Table */}
      <section className="mt-10">
        <h2 className="font-heading text-xl font-bold text-forest-dark dark:text-white">
          My Listed Products ({products.length})
        </h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-card dark:bg-[#102117]">
          <table className="w-full text-left text-sm">
            <thead className="bg-forest-soft/60 text-xs uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink/60">
                    You have not listed any products yet. Click &ldquo;Add New Product&rdquo; to publish your first crop.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold">{p.name}</td>
                    <td className="px-4 py-3">
                      {formatINR(p.price)} / {p.unit}
                    </td>
                    <td className="px-4 py-3">
                      {p.available_quantity} {p.unit}
                    </td>
                    <td className="px-4 py-3 capitalize">{p.status.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleProductActive(p)}
                        className="rounded-lg border border-forest/20 px-3 py-1 text-xs font-semibold text-forest-dark hover:bg-forest-soft"
                      >
                        {p.status === 'active' ? 'Deactivate' : 'Activate'}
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
