'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, CreditCard, MapPin, ShieldCheck, Truck } from 'lucide-react';
import type { Address, DeliveryMethod, PaymentMethod } from '@rythumarket/types';
import { addressSchema } from '@rythumarket/validation';
import {
  calculateDeliveryFee,
  formatINR,
  resolveEffectiveUnitPrice,
  TELANGANA_DISTRICTS,
} from '@rythumarket/shared';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

export default function CheckoutPage() {
  const { user, cartItems, refreshCart } = useApp();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('farmer_self_delivery');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay_online');
  const [couponCode, setCouponCode] = useState('');
  const [notes, setNotes] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);

  // New Address Fields
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [villageOrCity, setVillageOrCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [districtSlug, setDistrictSlug] = useState('hyderabad');

  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    order_id: string;
    order_number: string;
    total_amount: number;
  } | null>(null);

  useEffect(() => {
    async function loadAddresses() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !user) return;
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });
      const list = (data ?? []) as Address[];
      setAddresses(list);
      if (list[0]) setSelectedAddressId(list[0].id);
    }
    loadAddresses();
  }, [user]);

  const subtotal = cartItems.reduce((sum, item) => {
    if (!item.product) return sum;
    const unitPrice = resolveEffectiveUnitPrice(
      item.product.price,
      item.quantity,
      item.product.bulk_pricing ?? []
    );
    return sum + unitPrice * item.quantity;
  }, 0);

  const farmerCount = new Set(cartItems.map((i) => i.product?.farmer_id).filter(Boolean)).size;
  const estDelivery = calculateDeliveryFee(subtotal, deliveryMethod, farmerCount);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    const { data: distRow } = await supabase
      .from('districts')
      .select('id')
      .eq('slug', districtSlug)
      .single();

    const parsed = addressSchema.safeParse({
      label: 'Home',
      recipientName,
      phone,
      addressLine1,
      districtId: distRow?.id,
      villageOrCity,
      pincode,
      isDefault: addresses.length === 0,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid address');
      return;
    }

    const { data: created, error: insErr } = await supabase
      .from('addresses')
      .insert({
        user_id: user.id,
        label: parsed.data.label,
        recipient_name: parsed.data.recipientName,
        phone: parsed.data.phone,
        address_line_1: parsed.data.addressLine1,
        district_id: parsed.data.districtId,
        village_or_city: parsed.data.villageOrCity,
        pincode: parsed.data.pincode,
        is_default: parsed.data.isDefault,
      })
      .select('*')
      .single();

    if (insErr || !created) {
      setError(insErr?.message ?? 'Failed to save address');
      return;
    }
    const addr = created as Address;
    setAddresses((prev) => [addr, ...prev]);
    setSelectedAddressId(addr.id);
    setShowAddressForm(false);
  };

  const handlePlaceOrder = async () => {
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setError('Please sign in to place an order.');
      return;
    }
    if (deliveryMethod !== 'customer_pickup' && !selectedAddressId) {
      setError('Please select or add a Telangana delivery address.');
      return;
    }

    setPlacing(true);
    // Transaction-safe server-side checkout RPC (validates stock & computes authoritative totals)
    const { data, error: rpcErr } = await supabase.rpc('create_checkout_order', {
      p_delivery_method: deliveryMethod,
      p_delivery_address_id: deliveryMethod === 'customer_pickup' ? null : selectedAddressId,
      p_payment_method: paymentMethod,
      p_coupon_code: couponCode.trim() || null,
      p_notes: notes.trim() || null,
    });

    if (rpcErr || !data) {
      setPlacing(false);
      setError(rpcErr?.message ?? 'Checkout failed.');
      return;
    }

    const result = data as { order_id: string; order_number: string; total_amount: number };

    // If online Razorpay payment, request server-side Razorpay order creation
    if (paymentMethod !== 'cod') {
      const { error: fnErr } = await supabase.functions.invoke('razorpay-create-order', {
        body: { order_id: result.order_id },
      });
      if (fnErr) {
        // Order is created in pending payment state; user can complete payment once Razorpay keys are configured
        setError(
          'Order created in pending payment state. Configure RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Supabase Edge Functions to complete live online checkout.'
        );
      }
    }

    await refreshCart();
    setPlacing(false);
    setOrderSuccess(result);
  };

  if (orderSuccess) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-3xl border border-forest/20 bg-white p-10 shadow-soft dark:bg-[#102117]"
        >
          <CheckCircle2 className="mx-auto h-16 w-16 text-forest-light" />
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
            Order Placed Successfully!
          </h1>
          <p className="mt-2 text-sm text-ink/70">
            Order Number: <strong className="font-mono">{orderSuccess.order_number}</strong>
          </p>
          <p className="mt-1 text-lg font-bold text-forest">
            Total Verified Amount: {formatINR(orderSuccess.total_amount)}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/buyer/dashboard"
              className="rounded-full bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-dark"
            >
              Track My Order
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-full border border-forest/25 px-6 py-2.5 text-sm font-semibold text-forest-dark"
            >
              Print Invoice
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
        Secure Checkout
      </h1>
      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-forest">
        <ShieldCheck className="h-4 w-4" /> Server-side inventory lock &amp; authoritative price verification
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Fulfillment Method */}
          <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-sm dark:bg-[#102117]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold">
              <Truck className="h-5 w-5 text-forest" /> 1. Choose Delivery or Pickup
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: 'farmer_self_delivery' as const, title: 'Farmer Self-Delivery', desc: 'Delivered directly by farmer' },
                { id: 'delivery_partner' as const, title: 'Delivery Partner', desc: 'Registered RythuMarket rider' },
                { id: 'customer_pickup' as const, title: 'Farm Pickup (Free)', desc: 'Collect from farm / point' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDeliveryMethod(m.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    deliveryMethod === m.id
                      ? 'border-forest bg-forest-soft/60'
                      : 'border-forest/15 hover:bg-forest-soft/20'
                  }`}
                >
                  <p className="text-sm font-bold text-forest-dark">{m.title}</p>
                  <p className="mt-0.5 text-xs text-ink/60">{m.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Address Selection */}
          {deliveryMethod !== 'customer_pickup' && (
            <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-sm dark:bg-[#102117]">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-heading text-base font-bold">
                  <MapPin className="h-5 w-5 text-forest" /> 2. Telangana Delivery Address
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddressForm((s) => !s)}
                  className="text-xs font-bold text-forest hover:underline"
                >
                  + Add New Address
                </button>
              </div>

              {addresses.length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`rounded-2xl border p-4 text-left text-xs ${
                        selectedAddressId === addr.id
                          ? 'border-forest bg-forest-soft/50'
                          : 'border-forest/15'
                      }`}
                    >
                      <p className="font-bold text-sm">{addr.recipient_name}</p>
                      <p className="mt-1 text-ink/70">{addr.address_line_1}</p>
                      <p className="text-ink/70">
                        {addr.village_or_city} — {addr.pincode}
                      </p>
                      <p className="mt-1 font-medium text-forest">{addr.phone}</p>
                    </button>
                  ))}
                </div>
              )}

              {showAddressForm && (
                <form onSubmit={handleSaveAddress} className="mt-4 grid gap-3 border-t border-forest/10 pt-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Recipient Name"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Mobile Number (10 digits)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="House / Street / Landmark"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs sm:col-span-2"
                  />
                  <select
                    value={districtSlug}
                    onChange={(e) => setDistrictSlug(e.target.value)}
                    className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                  >
                    {TELANGANA_DISTRICTS.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="City / Village"
                    value={villageOrCity}
                    onChange={(e) => setVillageOrCity(e.target.value)}
                    className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Telangana PIN Code (e.g. 500001)"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
                  >
                    Save Address
                  </button>
                </form>
              )}
            </section>
          )}

          {/* 3. Payment Method */}
          <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-sm dark:bg-[#102117]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold">
              <CreditCard className="h-5 w-5 text-forest" /> 3. Payment Method
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { id: 'razorpay_online' as const, label: 'Razorpay (UPI / Cards / Net Banking)' },
                { id: 'cod' as const, label: 'Cash on Delivery (COD)' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`rounded-2xl border p-4 text-left text-sm font-semibold ${
                    paymentMethod === pm.id
                      ? 'border-forest bg-forest-soft/60 text-forest-dark'
                      : 'border-forest/15'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Discount Coupon Code (Optional)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Delivery / Pickup Notes (Optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm"
              />
            </div>
          </section>
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card dark:bg-[#102117]">
            <h2 className="font-heading text-lg font-bold">Payment Summary</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink/65">Subtotal ({cartItems.length} items)</span>
                <span className="font-semibold">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink/65">Estimated Delivery</span>
                <span className="font-semibold">
                  {estDelivery === 0 ? 'FREE' : formatINR(estDelivery)}
                </span>
              </div>
              <div className="flex justify-between border-t border-forest/15 pt-3 text-base font-bold text-forest-dark">
                <span>Estimated Total</span>
                <span>{formatINR(subtotal + estDelivery)}</span>
              </div>
            </div>

            {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}

            <button
              type="button"
              disabled={placing || cartItems.length === 0}
              onClick={handlePlaceOrder}
              className="mt-6 w-full rounded-xl bg-forest py-3.5 text-sm font-bold text-white shadow-soft hover:bg-forest-dark disabled:opacity-60"
            >
              {placing ? 'Verifying & Placing Order...' : 'Confirm & Place Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
