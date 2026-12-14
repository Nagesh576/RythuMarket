-- ============================================================================
-- RythuMarket — Supabase Schema & RLS Security Verification Tests
-- Run with: supabase test db (or psql against local Supabase Postgres)
-- ============================================================================

DO $$
DECLARE
  district_count INTEGER;
  category_count INTEGER;
  tables_without_rls INTEGER;
BEGIN
  -- 1. Verify all 33 Telangana districts are preloaded
  SELECT COUNT(*) INTO district_count
  FROM public.districts d
  JOIN public.states s ON s.id = d.state_id
  WHERE s.code = 'TS';

  IF district_count <> 33 THEN
    RAISE EXCEPTION 'Expected 33 Telangana districts, found %', district_count;
  END IF;

  -- 2. Verify all 15 default product categories are preloaded
  SELECT COUNT(*) INTO category_count FROM public.categories;
  IF category_count < 15 THEN
    RAISE EXCEPTION 'Expected at least 15 categories, found %', category_count;
  END IF;

  -- 3. Verify EVERY application table in public schema has RLS enabled
  SELECT COUNT(*) INTO tables_without_rls
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename NOT IN ('spatial_ref_sys')
    AND rowsecurity = FALSE;

  IF tables_without_rls > 0 THEN
    RAISE EXCEPTION 'Security failure: % public tables do not have RLS enabled', tables_without_rls;
  END IF;

  -- 4. Verify private buckets are NOT public
  IF EXISTS (
    SELECT 1 FROM storage.buckets
    WHERE id IN ('verification-documents', 'invoices') AND public = TRUE
  ) THEN
    RAISE EXCEPTION 'Security failure: verification-documents or invoices bucket is marked public';
  END IF;

  RAISE NOTICE 'ALL RYTHUMARKET SCHEMA & RLS SECURITY CHECKS PASSED!';
END;
$$;
