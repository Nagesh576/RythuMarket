'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Archive, Star, Trash2 } from 'lucide-react';
import { formatINR } from '@rythumarket/shared';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

interface AdminProductRow {
  id: string;
  name: string;
  price: number;
  unit: string;
  available_quantity: number;
  status: string;
  approval_status: string;
  is_featured: boolean;
  is_dev_sample: boolean;
  district?: { name: string } | null;
  category?: { name: string } | null;
}

interface AdminCategoryRow {
  id: string;
  name: string;
  name_te: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
}

function MarketplaceAdminContent() {
  const searchParams = useSearchParams();
  const { user, toast } = useAdmin();
  const [tab, setTab] = useState(searchParams.get('tab') ?? 'all');
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);

  const loadData = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase
        .from('products')
        .select('id, name, price, unit, available_quantity, status, approval_status, is_featured, is_dev_sample, district:districts(name), category:categories(name)')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
    ]);
    setProducts((prods ?? []) as unknown as AdminProductRow[]);
    setCategories((cats ?? []) as AdminCategoryRow[]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateProduct = async (
    prod: AdminProductRow,
    patch: Partial<AdminProductRow>,
    action: string
  ) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase.from('products').update(patch).eq('id', prod.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action,
      entityType: 'products',
      entityId: prod.id,
      updatedValue: patch as Record<string, unknown>,
    });
    toast(`Updated "${prod.name}".`);
    await loadData();
  };

  const archiveDevSamples = async () => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    const devIds = products.filter((p) => p.is_dev_sample && p.status !== 'archived').map((p) => p.id);
    if (devIds.length === 0) {
      toast('No active [DEV SAMPLE] listings found.', 'info');
      return;
    }
    await supabase.from('products').update({ status: 'archived' }).in('id', devIds);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'archive_dev_sample_products',
      entityType: 'products',
      reason: `Archived ${devIds.length} clearly labeled development sample products`,
    });
    toast(`Archived ${devIds.length} [DEV SAMPLE] products without touching real listings.`);
    await loadData();
  };

  const toggleCategory = async (cat: AdminCategoryRow) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase.from('categories').update({ is_active: !cat.is_active }).eq('id', cat.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'toggle_category',
      entityType: 'categories',
      entityId: cat.id,
      updatedValue: { is_active: !cat.is_active },
    });
    toast(`Category "${cat.name}" ${!cat.is_active ? 'enabled' : 'disabled'}.`);
    await loadData();
  };

  const visibleProducts = products.filter((p) => {
    if (tab === 'approvals') return p.approval_status === 'pending';
    if (tab === 'featured') return p.is_featured;
    if (tab === 'inventory') return p.available_quantity <= 20;
    return true;
  });

  const devSampleCount = products.filter((p) => p.is_dev_sample && p.status !== 'archived').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
            Marketplace, Products &amp; Categories
          </h1>
          <p className="text-xs text-gray-500">
            Moderate produce listings, feature seasonal crops, monitor stock, and manage categories
          </p>
        </div>

        <button
          type="button"
          onClick={archiveDevSamples}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-gold-soft px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-200"
        >
          <Trash2 className="h-3.5 w-3.5" /> Archive Dev Sample Data ({devSampleCount})
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All Products (${products.length})` },
          { id: 'approvals', label: 'Pending Approvals' },
          { id: 'featured', label: 'Featured' },
          { id: 'inventory', label: 'Low Stock' },
          { id: 'categories', label: `Categories (${categories.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === t.id ? 'bg-forest text-white' : 'border border-forest/15 bg-white text-gray-600 dark:bg-[#102117] dark:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'categories' ? (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Name (EN)</th>
                <th className="px-4 py-3">Name (తెలుగు)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono">{c.sort_order}</td>
                  <td className="px-4 py-3 font-bold">{c.name}</td>
                  <td className="px-4 py-3">{c.name_te}</td>
                  <td className="px-4 py-3">{c.is_active ? 'Active' : 'Disabled'}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleCategory(c)}
                      className="rounded-lg border border-forest/20 px-2.5 py-1 font-bold text-forest-dark"
                    >
                      {c.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Farmer Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {visibleProducts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold">{p.name}</p>
                    {p.is_dev_sample && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        DEV SAMPLE
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{p.district?.name ?? 'Telangana'}</td>
                  <td className="px-4 py-3 font-semibold text-forest">
                    {formatINR(p.price)} / {p.unit}
                  </td>
                  <td className="px-4 py-3">{p.available_quantity}</td>
                  <td className="px-4 py-3 capitalize">{p.status}</td>
                  <td className="px-4 py-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateProduct(p, { is_featured: !p.is_featured }, 'toggle_featured_product')
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold ${
                        p.is_featured ? 'bg-gold text-forest-dark' : 'border border-forest/20'
                      }`}
                    >
                      <Star className="h-3 w-3" /> {p.is_featured ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProduct(
                          p,
                          { status: p.status === 'active' ? 'archived' : 'active' },
                          'toggle_product_archive'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-forest/20 px-2 py-1 font-bold"
                    >
                      <Archive className="h-3 w-3" /> {p.status === 'active' ? 'Archive' : 'Restore'}
                    </button>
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

export default function MarketplaceAdminPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading Marketplace...</div>}>
      <MarketplaceAdminContent />
    </Suspense>
  );
}
