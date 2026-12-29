# RythuMarket Super Admin Portal — Setup & Deployment Guide

The **RythuMarket Super Admin Portal** lives in `apps/admin` inside the existing monorepo and connects to your existing Supabase project (`abgmdmsxbyahbbwzawfo`) as the single source of truth.

## 1. Local Development (Side-by-Side with Customer Website)

Run both apps simultaneously to preview real-time CMS, theme, and announcement publishing:

- **Customer Website (`http://localhost:3000`):**
  ```powershell
  pnpm.cmd dev:web
  ```
- **Super Admin Portal (`http://localhost:3001`):**
  ```powershell
  pnpm.cmd dev:admin
  ```

## 2. Independent Deployment on Vercel (`rythumarket-admin.vercel.app`)

1. Go to https://vercel.com/new and import the **same** `RythuMarket` GitHub repository as a **second Vercel project**.
2. Set **Project Name** to `rythumarket-admin`.
3. Under **Configure Project**:
   - **Root Directory:** `apps/admin`
   - **Framework Preset:** `Next.js`
   - Build & Install commands are pre-configured in `apps/admin/vercel.json`.
4. Add **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://abgmdmsxbyahbbwzawfo.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_2QRN8YXF6dsYK6cvclar3g_fZoqaY0W`
   - `NEXT_PUBLIC_LIVE_WEB_URL` = `https://rythu-market-nine.vercel.app`
5. Click **Deploy**.
6. Add `https://rythumarket-admin.vercel.app` to **Supabase → Authentication → URL Configuration → Redirect URLs**.

## 3. Administrator Security & RBAC

- Public registration is disabled on `apps/admin`.
- Every route is protected server-side by `apps/admin/src/middleware.ts` and database-side by Supabase RLS (`public.is_admin()`, `public.is_super_admin()`, `public.has_admin_permission()`).
- **8 RBAC Roles Seeded:** Super Admin, Operations Manager, Content Manager, Finance Manager, Customer Support, Marketing Manager, Delivery Manager, and Read-only Analyst.
- **Immutable Audit Logs:** Every sensitive admin action (CMS publish, revision restore, farmer verification, order status override, commission update, maintenance toggle) is appended to `public.audit_logs` with `previous_value`, `updated_value`, and `reason`.
