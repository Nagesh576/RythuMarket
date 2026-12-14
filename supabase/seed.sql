-- ============================================================================
-- RythuMarket — supabase/seed.sql
-- Reference data (33 Telangana districts + 15 categories) is already applied
-- in migration 0004_seed_telangana_and_categories.sql.
--
-- IMPORTANT: Do NOT insert fake production farmers, orders, or reviews here.
-- Use verified government LGD datasets to populate public.mandals and
-- public.villages when importing administrative location hierarchies.
-- ============================================================================

-- Ensure default settings exist if seed.sql is invoked standalone
INSERT INTO public.app_settings (key, value, description)
VALUES
  ('platform_commission', '{"rate": 2.5, "currency": "INR"}'::jsonb, 'Default platform commission percentage applied to farmer suborders'),
  ('default_region', '{"country": "India", "state": "Telangana", "state_code": "TS"}'::jsonb, 'Default geographical configuration')
ON CONFLICT (key) DO NOTHING;
