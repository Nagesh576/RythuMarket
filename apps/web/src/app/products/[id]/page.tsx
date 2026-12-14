'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  MapPin,
  MessageSquare,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import type { Product, Review } from '@rythumarket/types';
import { formatINR, MEASUREMENT_UNIT_LABELS, resolveEffectiveUnitPrice } from '@rythumarket/shared';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, addToCart, t } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      const [{ data: prod }, { data: rev }] = await Promise.all([
        supabase
          .from('products')
          .select(
            `*, images:product_images(*), category:categories(*), district:districts(*), farmer:farmer_profiles(*, profile:profiles(id, full_name, avatar_url))`
          )
          .eq('id', id)
          .maybeSingle(),
        supabase
          .from('reviews')
          .select('*, buyer:profiles(id, full_name)')
          .eq('product_id', id)
          .eq('is_approved', true)
          .order('created_at', { ascending: false }),
      ]);
      if (prod) {
        const typed = prod as Product;
        setProduct(typed);
        setQuantity(typed.min_order_quantity || 1);
      }
      setReviews((rev ?? []) as Review[]);
      setLoading(false);
    }
    load();
  }, [id]);

  const handleMessageFarmer = async () => {
    if (!user || !product?.farmer?.user_id) {
      router.push(`/login?next=/products/${id}`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data: conv, error } = await supabase
      .from('conversations')
      .insert({
        product_id: product.id,
        subject: `Inquiry: ${product.name}`,
      })
      .select('id')
      .single();

    if (!error && conv) {
      await supabase.from('conversation_members').insert([
        { conversation_id: conv.id, user_id: user.id },
        { conversation_id: conv.id, user_id: product.farmer.user_id },
      ]);
      router.push(`/messages?conversation=${conv.id}`);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-12">Loading product details...</div>;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold">Product Not Found</h1>
        <p className="mt-2 text-sm text-ink/65">
          This listing may have been removed or your Supabase project is not connected yet.
        </p>
        <Link
          href="/marketplace"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0
      ? product.images.map((i) => i.public_url)
      : ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80'];
  const effectiveUnitPrice = resolveEffectiveUnitPrice(
    product.price,
    quantity,
    product.bulk_pricing ?? []
  );
  const unitInfo = MEASUREMENT_UNIT_LABELS[product.unit];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/marketplace"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-forest/15 bg-white shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[activeImage]}
              alt={product.name}
              className="aspect-[4/3] w-full object-cover transition duration-300 hover:scale-105"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 ${
                    activeImage === idx ? 'border-forest' : 'border-transparent'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-forest-soft px-3 py-1 font-semibold text-forest-dark">
              {product.category?.name ?? 'Produce'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium text-ink/70 shadow-sm">
              <MapPin className="h-3.5 w-3.5 text-forest" />
              {product.district?.name ?? 'Telangana'}
              {product.mandal_name ? `, ${product.mandal_name}` : ''}
            </span>
          </div>

          <h1 className="mt-3 font-heading text-3xl font-bold text-ink dark:text-white">
            {product.name}
          </h1>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-heading text-3xl font-extrabold text-forest-dark dark:text-forest-light">
              {formatINR(effectiveUnitPrice)}
            </span>
            <span className="text-sm text-ink/60">/ {unitInfo?.en ?? product.unit}</span>
            <span className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-amber-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {product.rating_count > 0
                ? `${product.rating_avg.toFixed(1)} (${product.rating_count} reviews)`
                : 'No reviews yet'}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink/75 dark:text-gray-300">
            {product.description}
          </p>

          {/* Bulk Pricing Tiers */}
          {product.bulk_pricing && product.bulk_pricing.length > 0 && (
            <div className="mt-5 rounded-2xl border border-forest/15 bg-forest-soft/35 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-forest-dark">
                Bulk Purchase Pricing
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.bulk_pricing.map((tier) => (
                  <span
                    key={tier.min_qty}
                    className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-forest-dark shadow-sm"
                  >
                    {tier.min_qty}+ {unitInfo?.short}: {formatINR(tier.price_per_unit)}/{unitInfo?.short}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Meta details */}
          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-forest/10 bg-white p-3 dark:bg-[#102117]">
              <p className="text-ink/55">Available Stock</p>
              <p className="mt-0.5 font-semibold text-forest">
                {product.available_quantity} {unitInfo?.short}
              </p>
            </div>
            <div className="rounded-xl border border-forest/10 bg-white p-3 dark:bg-[#102117]">
              <p className="text-ink/55">Harvest Date</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-semibold">
                <Calendar className="h-3.5 w-3.5 text-forest" />
                {product.harvest_date ?? 'Fresh Seasonal'}
              </p>
            </div>
            <div className="rounded-xl border border-forest/10 bg-white p-3 dark:bg-[#102117]">
              <p className="text-ink/55">Fulfillment</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-semibold">
                <Truck className="h-3.5 w-3.5 text-forest" />
                {[
                  product.delivery_available ? 'Delivery' : null,
                  product.pickup_available ? 'Farm Pickup' : null,
                ]
                  .filter(Boolean)
                  .join(' & ')}
              </p>
            </div>
            <div className="rounded-xl border border-forest/10 bg-white p-3 dark:bg-[#102117]">
              <p className="text-ink/55">Farmer</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-semibold">
                {product.farmer?.farm_name ?? 'Telangana Farmer'}
                {product.farmer?.verification_status === 'verified' && (
                  <BadgeCheck className="h-4 w-4 text-forest-light" />
                )}
              </p>
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-forest/20 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(product.min_order_quantity || 1, q - 1))}
                className="px-3.5 py-2.5 text-lg font-bold text-forest"
              >
                −
              </button>
              <input
                type="number"
                min={product.min_order_quantity || 1}
                max={product.available_quantity}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-16 text-center text-sm font-semibold outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.available_quantity, q + 1))}
                className="px-3.5 py-2.5 text-lg font-bold text-forest"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                const res = await addToCart(product, quantity);
                setStatusMsg(res.ok ? 'Added to cart!' : res.error ?? 'Could not add');
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-6 py-3 text-sm font-bold text-white shadow-soft hover:bg-forest-dark"
            >
              <ShoppingCart className="h-4 w-4" />
              {t.actions.addToCart} ({formatINR(effectiveUnitPrice * quantity)})
            </button>

            <button
              type="button"
              onClick={handleMessageFarmer}
              className="inline-flex items-center gap-2 rounded-xl border border-forest/25 bg-white px-4 py-3 text-sm font-semibold text-forest-dark hover:bg-forest-soft"
            >
              <MessageSquare className="h-4 w-4" />
              {t.actions.contactFarmer}
            </button>
          </div>
          {statusMsg && <p className="mt-2 text-sm font-medium text-forest">{statusMsg}</p>}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-14 border-t border-forest/15 pt-10">
        <h2 className="font-heading text-2xl font-bold text-forest-dark dark:text-white">
          Customer Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-sm text-ink/60">
            No verified buyer reviews yet for this product.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm dark:bg-[#102117]"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm">{rev.buyer?.full_name ?? 'Verified Buyer'}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink/75 dark:text-gray-300">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
