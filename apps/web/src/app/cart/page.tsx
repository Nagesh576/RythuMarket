'use client';

import Link from 'next/link';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { formatINR, resolveEffectiveUnitPrice } from '@rythumarket/shared';
import { useApp } from '@/components/providers/AppProviders';

export default function CartPage() {
  const { cartItems, updateCartQuantity, removeCartItem, t } = useApp();

  const subtotal = cartItems.reduce((sum, item) => {
    if (!item.product) return sum;
    const unitPrice = resolveEffectiveUnitPrice(
      item.product.price,
      item.quantity,
      item.product.bulk_pricing ?? []
    );
    return sum + unitPrice * item.quantity;
  }, 0);

  const uniqueFarmers = new Set(
    cartItems.map((i) => i.product?.farmer_id).filter(Boolean)
  ).size;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
        Shopping Cart ({cartItems.length})
      </h1>
      <p className="mt-1 text-sm text-ink/65">
        Supports products from multiple Telangana farmers in one checkout — split automatically into farmer-specific suborders.
      </p>

      {cartItems.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-forest/25 bg-white p-12 text-center dark:bg-[#102117]">
          <ShoppingBag className="mx-auto h-10 w-10 text-forest" />
          <h2 className="mt-3 font-heading text-lg font-bold">{t.emptyStates.emptyCart}</h2>
          <Link
            href="/marketplace"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-dark"
          >
            Browse Fresh Produce <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cartItems.map((item) => {
              const p = item.product;
              if (!p) return null;
              const unitPrice = resolveEffectiveUnitPrice(
                p.price,
                item.quantity,
                p.bulk_pricing ?? []
              );
              const img =
                p.images?.find((i) => i.is_primary)?.public_url ??
                p.images?.[0]?.public_url ??
                'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-forest/15 bg-white p-4 shadow-sm dark:bg-[#102117]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img}
                    alt={p.name}
                    className="h-20 w-24 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-[180px]">
                    <Link
                      href={`/products/${p.id}`}
                      className="font-heading text-base font-bold text-ink hover:text-forest dark:text-white"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-ink/60">
                      Farmer: {p.farmer?.farm_name ?? 'Telangana Farmer'} • {p.district?.name ?? 'Telangana'}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-forest">
                      {formatINR(unitPrice)} / {p.unit}
                    </p>
                  </div>

                  <div className="flex items-center rounded-xl border border-forest/20 bg-cream">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      className="px-3 py-1.5 font-bold text-forest"
                    >
                      −
                    </button>
                    <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQuantity(
                          item.id,
                          Math.min(p.available_quantity, item.quantity + 1)
                        )
                      }
                      className="px-3 py-1.5 font-bold text-forest"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="font-heading text-base font-bold text-forest-dark dark:text-white">
                      {formatINR(unitPrice * item.quantity)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.id)}
                      className="mt-1 inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card dark:bg-[#102117]">
              <h2 className="font-heading text-lg font-bold text-forest-dark dark:text-white">
                Order Summary
              </h2>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink/65">Items Subtotal</span>
                  <span className="font-semibold">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/65">Farmer Suborders</span>
                  <span className="font-semibold">{uniqueFarmers}</span>
                </div>
                <div className="flex justify-between text-xs text-forest">
                  <span>Final total &amp; delivery</span>
                  <span>Verified server-side at checkout</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-3.5 text-sm font-bold text-white shadow-soft hover:bg-forest-dark"
              >
                {t.actions.checkout} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
