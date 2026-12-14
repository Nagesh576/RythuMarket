import { z } from 'zod';

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const telanganaPincodeSchema = z
  .string()
  .trim()
  .regex(/^50[0-9]{4}$/, 'Enter a valid 6-digit Telangana PIN code (starts with 50)');

export const publicRegistrationRoleSchema = z.enum(['farmer', 'buyer', 'delivery_partner']);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  phone: indianPhoneSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
  role: publicRegistrationRoleSchema,
  preferredLanguage: z.enum(['en', 'te']).default('en'),
  districtId: z.string().uuid('Select a valid Telangana district').optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const otpRequestSchema = z.object({
  phone: indianPhoneSchema,
});

export const otpVerifySchema = z.object({
  phone: indianPhoneSchema,
  token: z.string().trim().length(6, 'Enter the 6-digit OTP'),
});

export const farmerProfileSchema = z.object({
  farmName: z.string().trim().min(2, 'Farm name is required').max(150),
  districtId: z.string().uuid('Please select a Telangana district'),
  mandalId: z.string().uuid().optional().nullable(),
  mandalName: z.string().trim().min(2, 'Mandal name is required').max(100),
  villageId: z.string().uuid().optional().nullable(),
  villageName: z.string().trim().min(2, 'Village name is required').max(100),
  pincode: telanganaPincodeSchema,
  farmAddress: z.string().trim().max(300).optional(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  cropsCultivated: z.array(z.string().trim().min(1)).min(1, 'Add at least one crop'),
  farmingExperienceYears: z.coerce.number().int().min(0).max(80).optional().nullable(),
  farmSizeAcres: z.coerce.number().positive().max(10000).optional().nullable(),
  bio: z.string().trim().max(1000).optional(),
  supportsDelivery: z.boolean().default(true),
  supportsPickup: z.boolean().default(true),
});

export const bulkPricingTierSchema = z.object({
  min_qty: z.coerce.number().positive('Minimum quantity must be positive'),
  price_per_unit: z.coerce.number().positive('Bulk price must be positive'),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(160),
  nameTe: z.string().trim().max(160).optional().nullable(),
  categoryId: z.string().uuid('Select a valid category'),
  districtId: z.string().uuid('Select a valid district'),
  description: z.string().trim().min(10, 'Provide at least 10 characters of description').max(2500),
  price: z.coerce.number().positive('Price must be greater than 0').max(1000000),
  unit: z.enum(['kg', 'g', 'quintal', 'tonne', 'litre', 'dozen', 'piece', 'bag', 'bundle']),
  availableQuantity: z.coerce.number().min(0, 'Available stock cannot be negative').max(1000000),
  minOrderQuantity: z.coerce.number().positive('Minimum order quantity must be positive').default(1),
  bulkPricing: z.array(bulkPricingTierSchema).default([]),
  harvestDate: z.string().optional().nullable(),
  mandalName: z.string().trim().max(100).optional().nullable(),
  villageName: z.string().trim().max(100).optional().nullable(),
  farmingMethod: z
    .enum(['conventional', 'organic', 'natural', 'zero_budget', 'hydroponic'])
    .default('conventional'),
  organicCertified: z.boolean().default(false),
  deliveryAvailable: z.boolean().default(true),
  pickupAvailable: z.boolean().default(true),
  isSeasonal: z.boolean().default(false),
  status: z.enum(['draft', 'active', 'out_of_stock', 'inactive']).default('active'),
});

export const addressSchema = z.object({
  label: z.string().trim().min(2).max(50).default('Home'),
  recipientName: z.string().trim().min(2, 'Recipient name is required').max(120),
  phone: indianPhoneSchema,
  addressLine1: z.string().trim().min(5, 'Address line 1 is required').max(200),
  addressLine2: z.string().trim().max(200).optional().nullable(),
  districtId: z.string().uuid('Select a valid Telangana district'),
  mandalName: z.string().trim().max(100).optional().nullable(),
  villageOrCity: z.string().trim().min(2, 'Village or city is required').max(100),
  pincode: telanganaPincodeSchema,
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  isDefault: z.boolean().default(false),
});

export const checkoutSchema = z.object({
  deliveryMethod: z.enum(['farmer_self_delivery', 'customer_pickup', 'delivery_partner']),
  deliveryAddressId: z.string().uuid().optional().nullable(),
  paymentMethod: z.enum(['razorpay_online', 'razorpay_upi', 'razorpay_card', 'razorpay_netbanking', 'cod']),
  couponCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  orderItemId: z.string().uuid().optional().nullable(),
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  comment: z.string().trim().min(5, 'Write at least 5 characters').max(1500),
  imageUrls: z.array(z.string().url()).max(4).default([]),
});

export const messageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  messageType: z.enum(['text', 'bulk_inquiry', 'price_offer']).default('text'),
  metadata: z.record(z.unknown()).default({}),
});

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(5, 'Subject must be at least 5 characters').max(160),
  category: z.enum(['order', 'payment', 'delivery', 'farmer_verification', 'account', 'other']),
  description: z.string().trim().min(15, 'Please describe your issue in detail').max(3000),
  orderId: z.string().uuid().optional().nullable(),
});
