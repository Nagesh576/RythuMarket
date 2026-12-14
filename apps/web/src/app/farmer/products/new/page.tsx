'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import type { Category, District, MeasurementUnit } from '@rythumarket/types';
import { productSchema } from '@rythumarket/validation';
import {
  buildSecureUploadPath,
  STORAGE_BUCKETS,
  validateUploadFile,
} from '@rythumarket/database';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

const UNITS: MeasurementUnit[] = [
  'kg',
  'g',
  'quintal',
  'tonne',
  'litre',
  'dozen',
  'piece',
  'bag',
  'bundle',
];

export default function NewProductPage() {
  const router = useRouter();
  const { user } = useApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [name, setName] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [mandalName, setMandalName] = useState('');
  const [villageName, setVillageName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState<MeasurementUnit>('kg');
  const [availableQuantity, setAvailableQuantity] = useState('');
  const [minOrderQuantity, setMinOrderQuantity] = useState('1');
  const [harvestDate, setHarvestDate] = useState('');
  const [farmingMethod, setFarmingMethod] = useState<'conventional' | 'organic' | 'natural' | 'zero_budget' | 'hydroponic'>('conventional');
  const [organicCertified, setOrganicCertified] = useState(false);
  const [deliveryAvailable, setDeliveryAvailable] = useState(true);
  const [pickupAvailable, setPickupAvailable] = useState(true);
  const [bulkTiers, setBulkTiers] = useState<{ min_qty: string; price_per_unit: string }[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadMeta() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      const [{ data: cats }, { data: dists }] = await Promise.all([
        supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('districts').select('*').eq('is_active', true).order('name'),
      ]);
      const catList = (cats ?? []) as Category[];
      const distList = (dists ?? []) as District[];
      setCategories(catList);
      setDistricts(distList);
      if (catList[0]) setCategoryId(catList[0].id);
      if (distList[0]) setDistrictId(distList[0].id);
    }
    loadMeta();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = productSchema.safeParse({
      name,
      nameTe: nameTe || null,
      categoryId,
      districtId,
      description,
      price: Number(price),
      unit,
      availableQuantity: Number(availableQuantity),
      minOrderQuantity: Number(minOrderQuantity),
      bulkPricing: bulkTiers
        .filter((t) => t.min_qty && t.price_per_unit)
        .map((t) => ({ min_qty: Number(t.min_qty), price_per_unit: Number(t.price_per_unit) })),
      harvestDate: harvestDate || null,
      mandalName: mandalName || null,
      villageName: villageName || null,
      farmingMethod,
      organicCertified,
      deliveryAvailable,
      pickupAvailable,
      status: 'active',
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check product fields.');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setError('Please sign in as a farmer with Supabase configured.');
      return;
    }

    setSubmitting(true);
    const { data: farmer } = await supabase
      .from('farmer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!farmer) {
      setSubmitting(false);
      setError('Farmer profile not found for this account.');
      return;
    }

    const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const { data: created, error: insertErr } = await supabase
      .from('products')
      .insert({
        farmer_id: farmer.id,
        category_id: parsed.data.categoryId,
        district_id: parsed.data.districtId,
        name: parsed.data.name,
        name_te: parsed.data.nameTe,
        slug,
        description: parsed.data.description,
        price: parsed.data.price,
        unit: parsed.data.unit,
        available_quantity: parsed.data.availableQuantity,
        min_order_quantity: parsed.data.minOrderQuantity,
        bulk_pricing: parsed.data.bulkPricing,
        harvest_date: parsed.data.harvestDate,
        mandal_name: parsed.data.mandalName,
        village_name: parsed.data.villageName,
        farming_method: parsed.data.farmingMethod,
        organic_certified: parsed.data.organicCertified,
        delivery_available: parsed.data.deliveryAvailable,
        pickup_available: parsed.data.pickupAvailable,
        status: 'active',
      })
      .select('id')
      .single();

    if (insertErr || !created) {
      setSubmitting(false);
      setError(insertErr?.message ?? 'Failed to publish product.');
      return;
    }

    // Upload images to product-images bucket
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const check = validateUploadFile(file, 'image');
      if (!check.valid) continue;
      const path = buildSecureUploadPath(user.id, created.id, file.name);
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
        .upload(path, file);
      if (!upErr) {
        const { data: pub } = supabase.storage
          .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
          .getPublicUrl(path);
        await supabase.from('product_images').insert({
          product_id: created.id,
          storage_path: path,
          public_url: pub.publicUrl,
          is_primary: i === 0,
          sort_order: i,
        });
      }
    }

    setSubmitting(false);
    router.push('/farmer/dashboard');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/farmer/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Farmer Dashboard
      </Link>

      <h1 className="mt-4 font-heading text-3xl font-bold text-forest-dark dark:text-white">
        Publish New Agricultural Product
      </h1>
      <p className="mt-1 text-sm text-ink/65">
        Products published here immediately sync in real time to both the website and mobile app.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5 rounded-3xl border border-forest/15 bg-white p-7 shadow-card dark:bg-[#102117]"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Product Name (English)</label>
            <input
              type="text"
              required
              placeholder="e.g., Fresh Country Tomatoes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Product Name (తెలుగు — Optional)</label>
            <input
              type="text"
              placeholder="ఉదా: తాజా నాటు టమోటాలు"
              value={nameTe}
              onChange={(e) => setNameTe(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.name_te})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Telangana District</label>
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.name_te})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Mandal</label>
            <input
              type="text"
              value={mandalName}
              onChange={(e) => setMandalName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Village</label>
            <input
              type="text"
              value={villageName}
              onChange={(e) => setVillageName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="text-xs font-semibold">Your Price (₹)</label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Unit</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Available Stock</label>
            <input
              type="number"
              step="0.5"
              min="0"
              required
              value={availableQuantity}
              onChange={(e) => setAvailableQuantity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Min Order Qty</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              required
              value={minOrderQuantity}
              onChange={(e) => setMinOrderQuantity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Harvest Date</label>
            <input
              type="date"
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Farming Method</label>
            <select
              value={farmingMethod}
              onChange={(e) => setFarmingMethod(e.target.value as typeof farmingMethod)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
            >
              <option value="conventional">Conventional</option>
              <option value="organic">Organic</option>
              <option value="natural">Natural Farming</option>
              <option value="zero_budget">Zero Budget Natural Farming</option>
              <option value="hydroponic">Hydroponic</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Description</label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe freshness, crop variety, harvest quality, and packaging..."
            className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
          />
        </div>

        {/* Bulk Pricing Tiers */}
        <div className="rounded-2xl border border-forest/15 bg-forest-soft/30 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-forest-dark">Bulk Purchase Pricing (Optional)</span>
            <button
              type="button"
              onClick={() => setBulkTiers((prev) => [...prev, { min_qty: '', price_per_unit: '' }])}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-forest-dark shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Add Tier
            </button>
          </div>
          {bulkTiers.map((tier, idx) => (
            <div key={idx} className="mt-2.5 flex items-center gap-2">
              <input
                type="number"
                placeholder="Min Qty"
                value={tier.min_qty}
                onChange={(e) =>
                  setBulkTiers((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, min_qty: e.target.value } : t))
                  )
                }
                className="w-1/2 rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Bulk Price ₹/unit"
                value={tier.price_per_unit}
                onChange={(e) =>
                  setBulkTiers((prev) =>
                    prev.map((t, i) => (i === idx ? { ...t, price_per_unit: e.target.value } : t))
                  )
                }
                className="w-1/2 rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setBulkTiers((prev) => prev.filter((_, i) => i !== idx))}
                className="text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Options */}
        <div className="flex flex-wrap gap-5 text-xs font-semibold">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={deliveryAvailable}
              onChange={(e) => setDeliveryAvailable(e.target.checked)}
            />
            Delivery Available
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={pickupAvailable}
              onChange={(e) => setPickupAvailable(e.target.checked)}
            />
            Farm Pickup Available
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={organicCertified}
              onChange={(e) => setOrganicCertified(e.target.checked)}
            />
            Certified Organic (requires verification docs)
          </label>
        </div>

        {/* Multi-Image Upload */}
        <div>
          <label className="text-xs font-semibold">Product Photos (JPEG, PNG, WebP up to 5MB each)</label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest/25 bg-cream p-5 text-sm font-medium text-forest-dark hover:bg-forest-soft/40">
            <Upload className="h-4 w-4" />
            <span>{files.length > 0 ? `${files.length} image(s) selected` : 'Select product images'}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              className="hidden"
            />
          </label>
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-forest py-3.5 text-sm font-bold text-white shadow-soft hover:bg-forest-dark disabled:opacity-60"
        >
          {submitting ? 'Publishing Product...' : 'Publish Product to RythuMarket'}
        </button>
      </form>
    </div>
  );
}
