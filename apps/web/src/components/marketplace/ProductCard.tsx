'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Check,
  Heart,
  Leaf,
  MapPin,
  ShoppingCart,
  Star,
} from 'lucide-react';
import type { Product } from '@rythumarket/types';
import { formatINR, MEASUREMENT_UNIT_LABELS } from '@rythumarket/shared';
import { useApp } from '@/components/providers/AppProviders';

export function ProductCard({ product }: { product: Product }) {
  const { language, t, addToCart } = useApp();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const primaryImage =
    product.images?.find((img) => img.is_primary)?.public_url ??
    product.images?.[0]?.public_url ??
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80';

  const unitInfo = MEASUREMENT_UNIT_LABELS[product.unit];
  const isVerified = product.farmer?.verification_status === 'verified';

  const handleAdd = async () => {
    setAdding(true);
    setFeedback(null);
    const res = await addToCart(product, product.min_order_quantity || 1);
    setAdding(false);
    if (res.ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } else if (res.error) {
      setFeedback(res.error);
    }
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card transition hover:shadow-soft dark:border-forest-light/15 dark:bg-[#102117]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-forest-soft/30">
        <Link href={`/products/${product.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.organic_certified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-1 text-[11px] font-semibold text-white shadow">
              <Leaf className="h-3 w-3" /> Organic
            </span>
          )}
          {isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-forest-dark shadow">
              <BadgeCheck className="h-3.5 w-3.5 text-forest-light" /> Verified
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setWishlisted((w) => !w)}
          aria-label="Save to wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink/70 shadow transition hover:scale-105 hover:text-red-500"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink/60 dark:text-gray-400">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 text-forest" />
            {language === 'te' && product.district?.name_te
              ? product.district.name_te
              : product.district?.name ?? 'Telangana'}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-amber-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.rating_count > 0 ? product.rating_avg.toFixed(1) : 'New'}
          </span>
        </div>

        <Link
          href={`/products/${product.id}`}
          className="mt-1.5 line-clamp-1 font-heading text-base font-semibold text-ink transition hover:text-forest dark:text-white"
        >
          {language === 'te' && product.name_te ? product.name_te : product.name}
        </Link>

        <p className="mt-0.5 text-xs text-ink/65 dark:text-gray-400">
          By {product.farmer?.farm_name ?? product.farmer?.profile?.full_name ?? 'Telangana Farmer'}
        </p>

        <div className="mt-3 flex items-baseline justify-between">
          <div>
            <span className="font-heading text-xl font-bold text-forest-dark dark:text-forest-light">
              {formatINR(product.price)}
            </span>
            <span className="ml-1 text-xs text-ink/60 dark:text-gray-400">
              / {language === 'te' ? unitInfo?.te ?? product.unit : unitInfo?.short ?? product.unit}
            </span>
          </div>
          <span className="text-xs font-medium text-forest">
            {product.available_quantity} {unitInfo?.short ?? product.unit} left
          </span>
        </div>

        {feedback && <p className="mt-2 text-xs text-red-600">{feedback}</p>}

        <button
          type="button"
          disabled={adding || product.available_quantity <= 0}
          onClick={handleAdd}
          className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            added
              ? 'bg-forest-light text-white'
              : 'bg-forest text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:bg-gray-300'
          }`}
        >
          {added ? (
            <>
              <Check className="h-4 w-4" /> Added to Cart
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4" /> {t.actions.addToCart}
            </>
          )}
        </button>
      </div>
    </motion.article>
  );
}
