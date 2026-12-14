export type UserRole = 'farmer' | 'buyer' | 'delivery_partner' | 'admin';

export type SupportedLanguage = 'en' | 'te';

export type VerificationStatus = 'pending' | 'under_review' | 'verified' | 'rejected';

export type ProductStatus = 'draft' | 'active' | 'out_of_stock' | 'inactive' | 'archived';

export type MeasurementUnit =
  | 'kg'
  | 'g'
  | 'quintal'
  | 'tonne'
  | 'litre'
  | 'dozen'
  | 'piece'
  | 'bag'
  | 'bundle';

export type FarmingMethod =
  | 'conventional'
  | 'organic'
  | 'natural'
  | 'zero_budget'
  | 'hydroponic';

export type DeliveryMethod =
  | 'farmer_self_delivery'
  | 'customer_pickup'
  | 'delivery_partner';

export type OrderStatus =
  | 'order_placed'
  | 'confirmed'
  | 'preparing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refund_requested'
  | 'refunded';

export type PaymentMethod =
  | 'razorpay_online'
  | 'razorpay_upi'
  | 'razorpay_card'
  | 'razorpay_netbanking'
  | 'cod';

export type PaymentStatus =
  | 'pending'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type DeliveryStatus =
  | 'assigned'
  | 'accepted'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'failed'
  | 'cancelled';

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  preferred_language: SupportedLanguage;
  default_district_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRecord {
  id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
}

export interface District {
  id: string;
  state_id: string;
  name: string;
  name_te: string;
  slug: string;
  code: string;
  headquarters: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  created_at: string;
}

export interface Mandal {
  id: string;
  district_id: string;
  name: string;
  name_te: string | null;
  lgd_code: string | null;
  created_at: string;
}

export interface Village {
  id: string;
  mandal_id: string;
  district_id: string;
  name: string;
  name_te: string | null;
  pincode: string | null;
  lgd_code: string | null;
  created_at: string;
}

export interface FarmerProfile {
  id: string;
  user_id: string;
  farm_name: string;
  state_id: string | null;
  district_id: string | null;
  mandal_id: string | null;
  mandal_name: string | null;
  village_id: string | null;
  village_name: string | null;
  pincode: string | null;
  farm_address: string | null;
  latitude: number | null;
  longitude: number | null;
  crops_cultivated: string[];
  farming_experience_years: number | null;
  farm_size_acres: number | null;
  bio: string | null;
  verification_status: VerificationStatus;
  verified_at: string | null;
  rating_avg: number;
  rating_count: number;
  supports_delivery: boolean;
  supports_pickup: boolean;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  district?: District;
}

export interface BuyerProfile {
  id: string;
  user_id: string;
  buyer_type: 'individual' | 'retail' | 'restaurant' | 'supermarket' | 'wholesale';
  business_name: string | null;
  gst_number: string | null;
  preferred_district_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryPartnerProfile {
  id: string;
  user_id: string;
  vehicle_type: 'bike' | 'auto' | 'mini_truck' | 'van' | 'truck';
  vehicle_number: string | null;
  license_number: string | null;
  service_district_ids: string[];
  is_available: boolean;
  gps_tracking_consent: boolean;
  verification_status: VerificationStatus;
  completed_deliveries: number;
  total_earnings: number;
  rating_avg: number;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string | null;
  district_id: string | null;
  mandal_name: string | null;
  village_or_city: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  name_te: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon_name: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface BulkPricingTier {
  min_qty: number;
  price_per_unit: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  public_url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: string;
  farmer_id: string;
  category_id: string;
  district_id: string;
  name: string;
  name_te: string | null;
  slug: string;
  description: string;
  price: number;
  unit: MeasurementUnit;
  available_quantity: number;
  min_order_quantity: number;
  bulk_pricing: BulkPricingTier[];
  harvest_date: string | null;
  mandal_name: string | null;
  village_name: string | null;
  farming_method: FarmingMethod;
  organic_certified: boolean;
  delivery_available: boolean;
  pickup_available: boolean;
  status: ProductStatus;
  rating_avg: number;
  rating_count: number;
  is_seasonal: boolean;
  created_at: string;
  updated_at: string;
  images?: ProductImage[];
  category?: Category;
  district?: District;
  farmer?: FarmerProfile;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
  product?: Product;
}

export interface Order {
  id: string;
  order_number: string;
  buyer_id: string;
  delivery_method: DeliveryMethod;
  delivery_address_id: string | null;
  delivery_address_snapshot: Record<string, unknown> | null;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  coupon_code: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  farmer_orders?: FarmerOrder[];
}

export interface FarmerOrder {
  id: string;
  order_id: string;
  suborder_number: string;
  farmer_id: string;
  buyer_id: string;
  subtotal: number;
  commission_rate: number;
  commission_amount: number;
  farmer_net_amount: number;
  delivery_method: DeliveryMethod;
  status: OrderStatus;
  pickup_instructions: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  farmer?: FarmerProfile;
  order?: Order;
}

export interface OrderItem {
  id: string;
  order_id: string;
  farmer_order_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: MeasurementUnit;
  unit_price: number;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  buyer_id: string;
  provider: 'razorpay' | 'cod';
  provider_order_id: string | null;
  provider_payment_id: string | null;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  verified_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface Delivery {
  id: string;
  farmer_order_id: string;
  delivery_partner_id: string | null;
  delivery_method: DeliveryMethod;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  status: DeliveryStatus;
  delivery_fee: number;
  partner_earnings: number;
  tracking_active: boolean;
  picked_up_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  farmer_id: string;
  buyer_id: string;
  order_item_id: string | null;
  rating: number;
  comment: string | null;
  image_urls: string[];
  is_verified_purchase: boolean;
  is_approved: boolean;
  reported_count: number;
  created_at: string;
  updated_at: string;
  buyer?: Profile;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: 'order' | 'payment' | 'message' | 'verification' | 'inventory' | 'system';
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  product_id: string | null;
  subject: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  message_type: 'text' | 'bulk_inquiry' | 'price_offer' | 'system';
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface MarketPrice {
  id: string;
  crop_name: string;
  crop_name_te: string | null;
  variety: string | null;
  mandi_name: string;
  district_id: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  unit: string;
  price_date: string;
  source: string;
  source_url: string | null;
  created_at: string;
  district?: District;
}

export interface FarmerVerification {
  id: string;
  farmer_id: string;
  document_type: 'aadhaar' | 'pattadar_passbook' | 'land_record' | 'organic_certificate' | 'other';
  storage_path: string;
  status: VerificationStatus;
  reviewer_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}
