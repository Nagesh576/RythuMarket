# RythuMarket

**Empowering Farmers. Connecting Buyers. Eliminating Middlemen.**

RythuMarket is a full-stack, bilingual (English & తెలుగు) agricultural marketplace built for **all 33 districts of Telangana**, featuring a responsive Next.js website, a React Native (Expo) Android & iOS mobile application, an administration dashboard, and a unified Supabase backend.

## Architecture & Monorepo Structure

```text
RythuMarket/
├── apps/
│   ├── web/              # Next.js App Router, Tailwind CSS, Framer Motion, Recharts
│   └── mobile/           # React Native, Expo Router, SecureStore, Camera, Location
├── packages/
│   ├── types/            # Shared TypeScript domain interfaces
│   ├── shared/           # Design tokens, 33 Telangana districts, 15 categories, pricing logic
│   ├── validation/       # Shared Zod validation schemas (Telangana PINs, phone, products, checkout)
│   ├── translations/     # Complete English & Telugu (తెలుగు) dictionaries
│   └── database/         # Shared Supabase client, queries, Realtime subscriptions & Storage helpers
├── supabase/
│   ├── migrations/       # 38 PostgreSQL tables, PostGIS, FTS, RLS policies, Storage buckets, Seed
│   ├── functions/        # Razorpay order/verify/webhook & AGMARKNET sync Edge Functions
│   ├── tests/            # SQL schema & RLS verification tests
│   └── seed.sql
└── docs/
    ├── SUPABASE_SETUP.md
    └── DEPLOYMENT.md
```

## Key Capabilities

- **All 33 Telangana Districts Preloaded**: Every district from Adilabad to Yadadri Bhuvanagiri is seeded in PostgreSQL with Telugu names, slugs, headquarters, and PostGIS coordinates, plus GPS nearest-district detection.
- **Unified Real-Time Backend**: Both web and mobile share the same Supabase PostgreSQL database, Storage buckets, and Realtime channels.
- **Transaction-Safe Multi-Farmer Checkout**: Server-side `create_checkout_order()` PostgreSQL function locks inventory `FOR UPDATE`, validates stock and bulk pricing tiers, computes authoritative totals, splits multi-farmer carts into per-farmer suborders, and prevents overselling.
- **Strict Row Level Security (RLS)**: Enabled on all 38 application tables. Farmer verification documents and invoices live in private Storage buckets accessed only via short-lived signed URLs.
- **Role-Based Portals**: Dedicated dashboards for **Buyers**, **Farmers**, **Delivery Partners** (with consent-gated live GPS), and **Administrators** (provisioned strictly outside public registration).
- **Bilingual English & Telugu**: Persisted across sessions and devices in `profiles.preferred_language`.

## Quick Start

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Configure environment files:
   - Copy `apps/web/.env.example` → `apps/web/.env.local`
   - Copy `apps/mobile/.env.example` → `apps/mobile/.env`
3. Apply Supabase migrations & Edge Functions (see [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)).
4. Run the web application:
   ```bash
   pnpm dev:web
   ```
5. Run the mobile application:
   ```bash
   pnpm dev:mobile
   ```
6. Run tests & typechecking:
   ```bash
   pnpm test
   pnpm typecheck
   pnpm build:web
   ```
