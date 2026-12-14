import type { BulkPricingTier, MeasurementUnit } from '@rythumarket/types';

export const MEASUREMENT_UNIT_LABELS: Record<MeasurementUnit, { en: string; te: string; short: string }> = {
  kg: { en: 'Kilogram', te: 'కిలోగ్రాము', short: 'kg' },
  g: { en: 'Gram', te: 'గ్రాము', short: 'g' },
  quintal: { en: 'Quintal', te: 'క్వింటాల్', short: 'qtl' },
  tonne: { en: 'Tonne', te: 'టన్ను', short: 't' },
  litre: { en: 'Litre', te: 'లీటరు', short: 'L' },
  dozen: { en: 'Dozen', te: 'డజను', short: 'doz' },
  piece: { en: 'Piece', te: 'ముక్క', short: 'pc' },
  bag: { en: 'Bag', te: 'సంచి', short: 'bag' },
  bundle: { en: 'Bundle', te: 'కట్ట', short: 'bdl' },
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function resolveEffectiveUnitPrice(
  basePrice: number,
  quantity: number,
  bulkPricing: BulkPricingTier[] = []
): number {
  if (!bulkPricing.length || quantity <= 0) return basePrice;
  const sorted = [...bulkPricing].sort((a, b) => b.min_qty - a.min_qty);
  const matched = sorted.find((tier) => quantity >= tier.min_qty);
  return matched ? matched.price_per_unit : basePrice;
}

export function calculateDeliveryFee(
  subtotal: number,
  deliveryMethod: 'farmer_self_delivery' | 'customer_pickup' | 'delivery_partner',
  farmerGroupCount: number
): number {
  if (deliveryMethod === 'customer_pickup') return 0;
  if (subtotal >= 1000) return 0;
  const basePerFarmer = deliveryMethod === 'delivery_partner' ? 40 : 30;
  return basePerFarmer * Math.max(1, farmerGroupCount);
}

export function calculateCouponDiscount(
  subtotal: number,
  coupon: {
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    min_order_amount: number;
    max_discount_amount: number | null;
  } | null
): number {
  if (!coupon || subtotal < coupon.min_order_amount) return 0;
  let discount =
    coupon.discount_type === 'percentage'
      ? (subtotal * coupon.discount_value) / 100
      : coupon.discount_value;
  if (coupon.max_discount_amount !== null) {
    discount = Math.min(discount, coupon.max_discount_amount);
  }
  return Math.round(Math.min(discount, subtotal) * 100) / 100;
}
