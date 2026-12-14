# Supabase Backend Setup Guide — RythuMarket

Both the Next.js website (`apps/web`) and the React Native Expo mobile app (`apps/mobile`) connect to the **same Supabase project** so products, inventory, orders, messages, notifications, and deliveries stay synchronized in real time.

## 1. Create the Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project in the **ap-south-1 (Mumbai)** region for lowest latency across Telangana.
2. Copy your **Project URL** and **Publishable (anon) Key** from **Project Settings → API**.
3. Never expose `SUPABASE_SERVICE_ROLE_KEY` in `apps/web` or `apps/mobile` client code.

## 2. Run SQL Migrations (38 Tables, RLS, Storage Buckets & 33 Telangana Districts)

Apply the migrations in order via Supabase CLI or SQL Editor:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Migrations included:
- `0001_initial_schema.sql` — PostGIS + pgcrypto extensions, all 38 tables, constraints, indexes, full-text search, and `updated_at` triggers.
- `0002_functions_and_rls.sql` — `handle_new_user()` signup trigger, `guard_farmer_verification_fields()`, `recompute_ratings()`, transaction-safe `create_checkout_order()` RPC, RLS policies on all 38 tables, and `supabase_realtime` publication.
- `0003_storage_buckets.sql` — 7 storage buckets (`product-images`, `profile-images`, `category-images`, `banners`, `review-images`, and **private** `verification-documents` & `invoices`).
- `0004_seed_telangana_and_categories.sql` — India, Telangana, all **33 Telangana districts** (with Telugu names, slugs, headquarters, and PostGIS coordinates), all **15 default agricultural categories**, and default `app_settings`.

## 3. Configure Authentication Providers

In **Authentication → Providers**:
- Enable **Email** (with email confirmation enabled).
- Enable **Phone** and configure your SMS OTP provider (Twilio / MSG91 / Vonage).
- Enable **Google** OAuth and set redirect URLs:
  - `https://<your-domain>/auth/callback`
  - `http://localhost:3000/auth/callback`
  - `rythumarket://auth/callback`

## 4. Provision an Administrator Account (Protected Process)

Public registration strictly rejects the `admin` role. To grant admin access to a verified platform operator, run this SQL from the Supabase SQL Editor (service role):

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'admin@rythumarket.in'
ON CONFLICT (user_id, role) DO NOTHING;
```

## 5. Deploy Edge Functions & Secrets

```bash
supabase secrets set \
  RAZORPAY_KEY_ID=rzp_test_xxx \
  RAZORPAY_KEY_SECRET=xxx \
  RAZORPAY_WEBHOOK_SECRET=xxx \
  DATA_GOV_IN_API_KEY=xxx

supabase functions deploy razorpay-create-order
supabase functions deploy razorpay-verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase functions deploy sync-market-prices
```

## 6. Run Database Security Verification Tests

Execute `supabase/tests/rls_and_schema.test.sql` against your database to confirm all 33 Telangana districts, 15 categories, RLS coverage on every table, and private bucket flags pass.
