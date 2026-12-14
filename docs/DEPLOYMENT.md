# Production Deployment Guide — RythuMarket

## 1. Website Deployment (Vercel — Next.js App Router)

1. Import the `RythuMarket` repository into Vercel.
2. Set **Root Directory** to `apps/web`.
3. Configure Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (restricted by HTTP referrer to your production domain)
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://rythumarket.in`)
4. Deploy. Vercel uses `apps/web/vercel.json` to run `pnpm install` and `pnpm --filter @rythumarket/web build`.
5. Attach your custom domain in Vercel Domains and add `https://<your-domain>/auth/callback` to Supabase Auth Redirect URLs.

## 2. Mobile Application Deployment (Expo EAS — Android & iOS)

1. Navigate to `apps/mobile` and create `.env` from `.env.example`:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (restricted by Android package `in.rythumarket.app` / iOS bundle `in.rythumarket.app`)
2. Install EAS CLI and log in:
   ```bash
   npm install -g eas-cli
   eas login
   ```
3. Build Android APK for internal testing:
   ```bash
   eas build --platform android --profile preview
   ```
4. Build Android AAB for Google Play Store:
   ```bash
   eas build --platform android --profile production
   ```
5. Build iOS IPA for TestFlight / App Store:
   ```bash
   eas build --platform ios --profile production
   ```

## 3. Razorpay Webhook & Settlements Checklist

- During development and staging, use **Razorpay Test Mode** keys (`rzp_test_*`).
- Register your `razorpay-webhook` Edge Function URL in the Razorpay Dashboard for `payment.captured` and `payment.failed` events.
- Before enabling live farmer payouts in production, complete KYC and activate Razorpay Route / approved marketplace settlement rails.
