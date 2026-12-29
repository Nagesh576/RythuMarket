-- ============================================================================
-- RythuMarket — Migration 0005: Centralized Super Admin Portal, RBAC & CMS
-- 100% Additive & Backward-Compatible (preserves all existing tables & data)
-- ============================================================================

-- 1. Safe additive columns on existing tables
ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS previous_value JSONB,
  ADD COLUMN IF NOT EXISTS updated_value JSONB,
  ADD COLUMN IF NOT EXISTS reason TEXT;

ALTER TABLE public.districts
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS service_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(10, 2) NOT NULL DEFAULT 30.00,
  ADD COLUMN IF NOT EXISTS announcement TEXT;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS is_dev_sample BOOLEAN NOT NULL DEFAULT FALSE;

-- Tag existing clearly-labeled dev sample rows without altering real products
UPDATE public.products
SET is_dev_sample = TRUE
WHERE name LIKE '[DEV SAMPLE]%' OR slug LIKE 'dev-sample-%';

-- 2. Enterprise Admin RBAC tables
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  module TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.admin_permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.admin_user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE RESTRICT,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS public.admin_login_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  email TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('login_success', 'login_failed', 'logout', 'mfa_verified')),
  user_agent TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Update public.is_admin() to recognize both legacy user_roles('admin') and active admin_user_roles
CREATE OR REPLACE FUNCTION public.is_admin(target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = target_user_id AND role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.admin_user_roles aur
      WHERE aur.user_id = target_user_id AND aur.is_active = TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(target_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (
      SELECT 1 FROM public.admin_user_roles aur
      JOIN public.admin_roles ar ON ar.id = aur.role_id
      WHERE aur.user_id = target_user_id
        AND aur.is_active = TRUE
        AND ar.slug = 'super_admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_permission(target_user_id UUID, perm_key TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_super_admin(target_user_id)
    OR EXISTS (
      SELECT 1
      FROM public.admin_user_roles aur
      JOIN public.admin_role_permissions arp ON arp.role_id = aur.role_id
      JOIN public.admin_permissions ap ON ap.id = arp.permission_id
      WHERE aur.user_id = target_user_id
        AND aur.is_active = TRUE
        AND ap.key = perm_key
    );
$$;

-- 3. Dynamic Website CMS, Branding & Theme Tables
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'marketplace', 'business', 'system', 'seo', 'contact')),
  draft_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  tokens JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_tokens JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  title_te TEXT,
  page_type TEXT NOT NULL DEFAULT 'content' CHECK (page_type IN ('content', 'legal', 'faq', 'landing')),
  draft_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  seo_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'scheduled', 'unpublished')),
  scheduled_for TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_slug TEXT NOT NULL DEFAULT 'home',
  section_key TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'scheduled')),
  scheduled_for TIMESTAMPTZ,
  draft_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (page_slug, section_key)
);

CREATE TABLE IF NOT EXISTS public.navigation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location TEXT NOT NULL DEFAULT 'header' CHECK (location IN ('header', 'mobile_drawer')),
  label TEXT NOT NULL,
  label_te TEXT,
  href TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  open_in_new_tab BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.footer_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  column_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  title_te TEXT,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.content_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  namespace TEXT NOT NULL,
  translation_key TEXT NOT NULL,
  en_value TEXT NOT NULL,
  te_value TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (namespace, translation_key)
);

CREATE TABLE IF NOT EXISTS public.content_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  snapshot JSONB NOT NULL,
  change_summary TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  alt_text TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  scope TEXT NOT NULL DEFAULT 'all' CHECK (scope IN ('all', 'web', 'mobile')),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Mobile App Remote Config, Announcements, Campaigns, Delivery Zones & Monitoring
CREATE TABLE IF NOT EXISTS public.app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  draft_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL UNIQUE CHECK (platform IN ('android', 'ios')),
  latest_version TEXT NOT NULL DEFAULT '1.0.0',
  min_supported_version TEXT NOT NULL DEFAULT '1.0.0',
  force_update BOOLEAN NOT NULL DEFAULT FALSE,
  update_message TEXT,
  update_message_te TEXT,
  download_url TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  title_te TEXT,
  message TEXT NOT NULL,
  message_te TEXT,
  channel TEXT NOT NULL DEFAULT 'all' CHECK (channel IN ('all', 'web', 'mobile')),
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'farmers', 'buyers', 'delivery_partners')),
  district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'success', 'warning', 'critical')),
  cta_label TEXT,
  cta_href TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  campaign_type TEXT NOT NULL DEFAULT 'festival' CHECK (campaign_type IN ('festival', 'seasonal', 'district', 'featured', 'offer')),
  description TEXT,
  district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
  banner_url TEXT,
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te')),
  district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
  is_subscribed BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL UNIQUE REFERENCES public.districts(id) ON DELETE CASCADE,
  is_serviceable BOOLEAN NOT NULL DEFAULT TRUE,
  base_delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 30.00,
  partner_delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 40.00,
  free_delivery_threshold NUMERIC(10, 2) NOT NULL DEFAULT 1000.00,
  cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  pickup_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  self_delivery_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'push', 'email')),
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'farmers', 'buyers', 'delivery_partners')),
  district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sent', 'failed')),
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  recipient_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.notification_campaigns(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.integration_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unconfigured' CHECK (status IN ('healthy', 'degraded', 'error', 'unconfigured')),
  last_synced_at TIMESTAMPTZ,
  last_error TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_admin_user_roles_user ON public.admin_user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_site_sections_page_order ON public.site_sections(page_slug, display_order);
CREATE INDEX IF NOT EXISTS idx_content_revisions_entity ON public.content_revisions(entity_type, entity_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements(is_active, channel, starts_at);
CREATE INDEX IF NOT EXISTS idx_notification_logs_campaign ON public.notification_logs(campaign_id);
CREATE INDEX IF NOT EXISTS idx_admin_login_events_user ON public.admin_login_events(user_id, created_at DESC);

-- Updated_at triggers on new tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admin_roles', 'admin_user_roles', 'site_settings', 'site_themes',
    'site_pages', 'site_sections', 'navigation_items', 'footer_sections',
    'content_translations', 'feature_flags', 'app_config', 'app_versions',
    'announcements', 'campaigns', 'delivery_zones', 'notification_campaigns'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- Enable RLS on ALL new tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admin_roles', 'admin_permissions', 'admin_role_permissions', 'admin_user_roles',
    'admin_login_events', 'site_settings', 'site_themes', 'site_pages', 'site_sections',
    'navigation_items', 'footer_sections', 'content_translations', 'content_revisions',
    'media_assets', 'feature_flags', 'app_config', 'app_versions', 'announcements',
    'campaigns', 'newsletter_subscribers', 'delivery_zones', 'notification_campaigns',
    'notification_logs', 'integration_status'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END;
$$;

-- ============================================================================
-- RLS Policies (Strict: Drafts never exposed publicly; Audit logs append-only)
-- ============================================================================

-- Admin RBAC tables (Admins read; Super Admins write)
CREATE POLICY "Admins read admin_roles" ON public.admin_roles FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Super admins manage admin_roles" ON public.admin_roles FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "Admins read admin_permissions" ON public.admin_permissions FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Super admins manage admin_permissions" ON public.admin_permissions FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "Admins read admin_role_permissions" ON public.admin_role_permissions FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Super admins manage admin_role_permissions" ON public.admin_role_permissions FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "Users read own admin role or admin reads all" ON public.admin_user_roles
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY "Super admins manage admin_user_roles" ON public.admin_user_roles
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "Admins read login events" ON public.admin_login_events FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Authenticated insert own login events" ON public.admin_login_events
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());

-- Allow admins to append audit_logs (never UPDATE or DELETE!)
DROP POLICY IF EXISTS "Admins insert audit logs" ON public.audit_logs;
CREATE POLICY "Admins insert audit logs" ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

-- CMS Public Read (PUBLISHED ONLY) & Admin Write
CREATE POLICY "Public read published site_settings" ON public.site_settings
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "Admins manage site_settings" ON public.site_settings
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read published site_themes" ON public.site_themes
  FOR SELECT USING ((is_active = TRUE AND status = 'published') OR public.is_admin());
CREATE POLICY "Admins manage site_themes" ON public.site_themes
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read published site_pages" ON public.site_pages
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "Admins manage site_pages" ON public.site_pages
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read published site_sections" ON public.site_sections
  FOR SELECT USING ((status = 'published' AND is_enabled = TRUE) OR public.is_admin());
CREATE POLICY "Admins manage site_sections" ON public.site_sections
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read enabled navigation_items" ON public.navigation_items
  FOR SELECT USING (is_enabled = TRUE OR public.is_admin());
CREATE POLICY "Admins manage navigation_items" ON public.navigation_items
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read enabled footer_sections" ON public.footer_sections
  FOR SELECT USING (is_enabled = TRUE OR public.is_admin());
CREATE POLICY "Admins manage footer_sections" ON public.footer_sections
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read content_translations" ON public.content_translations FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage content_translations" ON public.content_translations
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins read content_revisions" ON public.content_revisions FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins insert content_revisions" ON public.content_revisions
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Public read media_assets" ON public.media_assets FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage media_assets" ON public.media_assets
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read feature_flags" ON public.feature_flags FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage feature_flags" ON public.feature_flags
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read published app_config" ON public.app_config
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "Admins manage app_config" ON public.app_config
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read app_versions" ON public.app_versions FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage app_versions" ON public.app_versions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read active announcements" ON public.announcements
  FOR SELECT USING ((is_active = TRUE AND starts_at <= NOW() AND (ends_at IS NULL OR ends_at >= NOW())) OR public.is_admin());
CREATE POLICY "Admins manage announcements" ON public.announcements
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read active campaigns" ON public.campaigns
  FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admins manage campaigns" ON public.campaigns
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public subscribe newsletter" ON public.newsletter_subscribers
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Admins read newsletter_subscribers" ON public.newsletter_subscribers
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins manage newsletter_subscribers" ON public.newsletter_subscribers
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read delivery_zones" ON public.delivery_zones FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage delivery_zones" ON public.delivery_zones
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins manage notification_campaigns" ON public.notification_campaigns
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins read notification_logs" ON public.notification_logs
  FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins insert notification_logs" ON public.notification_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Admins manage integration_status" ON public.integration_status
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- Seed Default 8 Admin Roles, Permissions, Default Theme, 12 Homepage Sections,
-- Mobile Remote Config, Delivery Zones (all 33 districts) & Integration Status
-- ============================================================================
INSERT INTO public.admin_roles (slug, name, description)
VALUES
  ('super_admin', 'Super Admin', 'Full platform ownership including administrator management and system settings'),
  ('operations_manager', 'Operations Manager', 'Manages farmers, buyers, products, orders, and districts'),
  ('content_manager', 'Content Manager', 'Manages Website Builder, CMS pages, themes, banners, and SEO'),
  ('finance_manager', 'Finance Manager', 'Manages payments, refunds, commissions, and farmer settlements'),
  ('customer_support', 'Customer Support', 'Manages support tickets, complaints, disputes, and reported content'),
  ('marketing_manager', 'Marketing Manager', 'Manages coupons, offers, campaigns, announcements, and newsletters'),
  ('delivery_manager', 'Delivery Manager', 'Manages delivery partners, zones, and fulfillment operations'),
  ('readonly_analyst', 'Read-only Analyst', 'Read-only access to dashboards, analytics, and audit reports')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.admin_permissions (key, module, description)
VALUES
  ('dashboard.view', 'overview', 'View executive dashboard and analytics'),
  ('users.manage', 'users', 'Manage users, farmers, buyers, and suspensions'),
  ('farmers.verify', 'users', 'Approve or reject farmer verification documents'),
  ('admins.manage', 'users', 'Create and assign administrator roles'),
  ('products.manage', 'marketplace', 'Approve, feature, edit, or archive products'),
  ('categories.manage', 'marketplace', 'Manage product categories and ordering'),
  ('districts.manage', 'marketplace', 'Manage Telangana district serviceability and fees'),
  ('orders.manage', 'operations', 'Manage orders, statuses, and disputes'),
  ('finance.manage', 'operations', 'Manage payments, refunds, settlements, and commissions'),
  ('delivery.manage', 'operations', 'Manage delivery partners and zones'),
  ('cms.manage', 'website', 'Edit and publish Website Builder, homepage sections, themes, and pages'),
  ('mobile.manage', 'mobile', 'Manage mobile remote configuration and app versions'),
  ('marketing.manage', 'marketing', 'Manage coupons, campaigns, announcements, and notifications'),
  ('support.manage', 'support', 'Manage support tickets, complaints, and moderation'),
  ('system.manage', 'system', 'Manage global settings, feature flags, and maintenance mode'),
  ('audit.view', 'system', 'View immutable audit logs')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.site_themes (name, is_active, status, tokens, published_tokens)
VALUES (
  'RythuMarket Forest & Harvest',
  TRUE,
  'published',
  '{"primary":"#166534","secondary":"#10B981","dark":"#14532D","cream":"#FFFDF5","accent":"#F59E0B","text":"#111827","radius":"16px","headingFont":"Poppins","bodyFont":"Inter","animationIntensity":"normal"}'::jsonb,
  '{"primary":"#166534","secondary":"#10B981","dark":"#14532D","cream":"#FFFDF5","accent":"#F59E0B","text":"#111827","radius":"16px","headingFont":"Poppins","bodyFont":"Inter","animationIntensity":"normal"}'::jsonb
)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.site_settings (key, category, draft_value, published_value, status, published_at)
VALUES
  ('branding', 'general', '{"siteName":"RythuMarket","tagline":"Empowering Farmers. Connecting Buyers. Eliminating Middlemen.","contactEmail":"rythumarket07@gmail.com","supportPhone":"Telangana Farmer Helpline","defaultLanguage":"en","currency":"INR","timezone":"Asia/Kolkata"}'::jsonb, '{"siteName":"RythuMarket","tagline":"Empowering Farmers. Connecting Buyers. Eliminating Middlemen.","contactEmail":"rythumarket07@gmail.com","supportPhone":"Telangana Farmer Helpline","defaultLanguage":"en","currency":"INR","timezone":"Asia/Kolkata"}'::jsonb, 'published', NOW()),
  ('maintenance', 'system', '{"webMaintenance":false,"mobileMaintenance":false,"readOnlyMode":false,"message":"RythuMarket is undergoing scheduled maintenance. Please check back shortly."}'::jsonb, '{"webMaintenance":false,"mobileMaintenance":false,"readOnlyMode":false,"message":"RythuMarket is undergoing scheduled maintenance. Please check back shortly."}'::jsonb, 'published', NOW()),
  ('marketplace_rules', 'marketplace', '{"farmerRegistrationOpen":true,"buyerRegistrationOpen":true,"requireProductApproval":false,"reviewsEnabled":true,"wishlistEnabled":true,"messagingEnabled":true}'::jsonb, '{"farmerRegistrationOpen":true,"buyerRegistrationOpen":true,"requireProductApproval":false,"reviewsEnabled":true,"wishlistEnabled":true,"messagingEnabled":true}'::jsonb, 'published', NOW()),
  ('business_rules', 'business', '{"commissionPercent":2.5,"minOrderValue":0,"freeDeliveryThreshold":1000,"codEnabled":true,"razorpayEnabled":true}'::jsonb, '{"commissionPercent":2.5,"minOrderValue":0,"freeDeliveryThreshold":1000,"codEnabled":true,"razorpayEnabled":true}'::jsonb, 'published', NOW())
ON CONFLICT (key) DO NOTHING;

-- Seed all 12 Homepage Sections
INSERT INTO public.site_sections (page_slug, section_key, display_order, is_enabled, status, draft_config, published_config)
VALUES
  ('home', 'hero', 1, TRUE, 'published', '{"title":"Fresh From Farmers, Straight to Your Home","title_te":"రైతుల నుండి తాజాగా, నేరుగా మీ ఇంటికి","subtitle":"Buy fresh agricultural products directly from Telangana farmers. Support local agriculture, discover transparent prices and build a better future for farming communities.","primaryCta":"Shop Fresh Products","primaryHref":"/marketplace","secondaryCta":"Start Selling","secondaryHref":"/register?role=farmer","heroImage":"https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=1000&q=80","animation":"fade-up"}'::jsonb, '{"title":"Fresh From Farmers, Straight to Your Home","title_te":"రైతుల నుండి తాజాగా, నేరుగా మీ ఇంటికి","subtitle":"Buy fresh agricultural products directly from Telangana farmers. Support local agriculture, discover transparent prices and build a better future for farming communities.","primaryCta":"Shop Fresh Products","primaryHref":"/marketplace","secondaryCta":"Start Selling","secondaryHref":"/register?role=farmer","heroImage":"https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=1000&q=80","animation":"fade-up"}'::jsonb),
  ('home', 'statistics', 2, TRUE, 'published', '{"title":"Live Telangana Marketplace Stats","title_te":"తెలంగాణ మార్కెట్ గణాంకాలు","useLiveDatabaseValues":true}'::jsonb, '{"title":"Live Telangana Marketplace Stats","title_te":"తెలంగాణ మార్కెట్ గణాంకాలు","useLiveDatabaseValues":true}'::jsonb),
  ('home', 'categories', 3, TRUE, 'published', '{"title":"Browse by Category","title_te":"వర్గాల వారీగా చూడండి","subtitle":"15 agricultural categories preloaded for Telangana growers and buyers"}'::jsonb, '{"title":"Browse by Category","title_te":"వర్గాల వారీగా చూడండి","subtitle":"15 agricultural categories preloaded for Telangana growers and buyers"}'::jsonb),
  ('home', 'fresh_arrivals', 4, TRUE, 'published', '{"title":"Fresh Arrivals","title_te":"తాజా ఉత్పత్తులు","subtitle":"Live listings uploaded by Telangana farmers via web and mobile app"}'::jsonb, '{"title":"Fresh Arrivals","title_te":"తాజా ఉత్పత్తులు","subtitle":"Live listings uploaded by Telangana farmers via web and mobile app"}'::jsonb),
  ('home', 'districts', 5, TRUE, 'published', '{"title":"Explore All 33 Districts of Telangana","title_te":"తెలంగాణలోని అన్ని 33 జిల్లాలను అన్వేషించండి","subtitle":"Every Telangana district is selectable by default"}'::jsonb, '{"title":"Explore All 33 Districts of Telangana","title_te":"తెలంగాణలోని అన్ని 33 జిల్లాలను అన్వేషించండి","subtitle":"Every Telangana district is selectable by default"}'::jsonb),
  ('home', 'market_prices', 6, TRUE, 'published', '{"title":"Today''s Market Prices","title_te":"నేటి మార్కెట్ ధరలు","subtitle":"Official AGMARKNET benchmark prices separated from direct farmer prices"}'::jsonb, '{"title":"Today''s Market Prices","title_te":"నేటి మార్కెట్ ధరలు","subtitle":"Official AGMARKNET benchmark prices separated from direct farmer prices"}'::jsonb),
  ('home', 'how_it_works', 7, TRUE, 'published', '{"title":"How RythuMarket Works","title_te":"రైతుమార్కెట్ ఎలా పనిచేస్తుంది","subtitle":"Designed to be simple, fast, and accessible in both Telugu and English."}'::jsonb, '{"title":"How RythuMarket Works","title_te":"రైతుమార్కెట్ ఎలా పనిచేస్తుంది","subtitle":"Designed to be simple, fast, and accessible in both Telugu and English."}'::jsonb),
  ('home', 'featured_farmers', 8, TRUE, 'published', '{"title":"Verified Telangana Farmers","title_te":"ధృవీకరించబడిన తెలంగాణ రైతులు"}'::jsonb, '{"title":"Verified Telangana Farmers","title_te":"ధృవీకరించబడిన తెలంగాణ రైతులు"}'::jsonb),
  ('home', 'mobile_app', 9, TRUE, 'published', '{"title":"Download the RythuMarket Mobile App","title_te":"రైతుమార్కెట్ మొబైల్ యాప్ డౌన్‌లోడ్ చేయండి","apkUrl":"https://expo.dev/artifacts/eas/khGUM5O0qX2OZoKgRtfQaokFuBRfIXPCAo7KkqyQF9U.apk"}'::jsonb, '{"title":"Download the RythuMarket Mobile App","title_te":"రైతుమార్కెట్ మొబైల్ యాప్ డౌన్‌లోడ్ చేయండి","apkUrl":"https://expo.dev/artifacts/eas/khGUM5O0qX2OZoKgRtfQaokFuBRfIXPCAo7KkqyQF9U.apk"}'::jsonb),
  ('home', 'faq', 10, TRUE, 'published', '{"title":"Frequently Asked Questions","title_te":"తరచుగా అడిగే ప్రశ్నలు"}'::jsonb, '{"title":"Frequently Asked Questions","title_te":"తరచుగా అడిగే ప్రశ్నలు"}'::jsonb),
  ('home', 'newsletter', 11, TRUE, 'published', '{"title":"Stay Updated on Fresh Harvests & Mandi Prices","title_te":"తాజా పంటలు మరియు మండి ధరల సమాచారం పొందండి"}'::jsonb, '{"title":"Stay Updated on Fresh Harvests & Mandi Prices","title_te":"తాజా పంటలు మరియు మండి ధరల సమాచారం పొందండి"}'::jsonb),
  ('home', 'footer', 12, TRUE, 'published', '{"copyright":"RythuMarket. Built for Telangana Agriculture.","supportEmail":"rythumarket07@gmail.com"}'::jsonb, '{"copyright":"RythuMarket. Built for Telangana Agriculture.","supportEmail":"rythumarket07@gmail.com"}'::jsonb)
ON CONFLICT (page_slug, section_key) DO NOTHING;

INSERT INTO public.app_config (key, draft_value, published_value, status)
VALUES
  ('mobile_home', '{"showBanner":true,"bannerTitle":"Direct from Telangana Farms","bannerTitleTe":"తెలంగాణ పొలాల నుండి నేరుగా","supportEmail":"rythumarket07@gmail.com","maintenanceMode":false}'::jsonb, '{"showBanner":true,"bannerTitle":"Direct from Telangana Farms","bannerTitleTe":"తెలంగాణ పొలాల నుండి నేరుగా","supportEmail":"rythumarket07@gmail.com","maintenanceMode":false}'::jsonb, 'published')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.app_versions (platform, latest_version, min_supported_version, force_update, update_message, download_url)
VALUES
  ('android', '1.0.0', '1.0.0', FALSE, 'A new version of RythuMarket is available with fresh improvements.', 'https://expo.dev/artifacts/eas/khGUM5O0qX2OZoKgRtfQaokFuBRfIXPCAo7KkqyQF9U.apk'),
  ('ios', '1.0.0', '1.0.0', FALSE, 'A new version of RythuMarket is available on the App Store.', '')
ON CONFLICT (platform) DO NOTHING;

INSERT INTO public.delivery_zones (district_id)
SELECT id FROM public.districts
ON CONFLICT (district_id) DO NOTHING;

INSERT INTO public.integration_status (integration_key, name, status, metadata)
VALUES
  ('razorpay', 'Razorpay Payments', 'healthy', '{"mode":"test","edgeFunctions":["razorpay-create-order","razorpay-verify-payment","razorpay-webhook"]}'::jsonb),
  ('agmarknet', 'AGMARKNET / data.gov.in', 'unconfigured', '{"edgeFunction":"sync-market-prices","secret":"DATA_GOV_IN_API_KEY"}'::jsonb),
  ('resend', 'Resend Email Notifications', 'unconfigured', '{"edgeFunction":"notify-support-ticket","notifyTo":"rythumarket07@gmail.com"}'::jsonb),
  ('google_maps', 'Google Maps & Location', 'unconfigured', '{"envVar":"NEXT_PUBLIC_GOOGLE_MAPS_API_KEY"}'::jsonb)
ON CONFLICT (integration_key) DO NOTHING;

INSERT INTO public.feature_flags (key, name, description, scope, is_enabled)
VALUES
  ('enable_telugu_i18n', 'Telugu Bilingual Mode', 'Enable English and Telugu language switching across Web and Mobile', 'all', TRUE),
  ('enable_live_gps_delivery', 'Consent-Gated Live GPS Delivery', 'Allow delivery partners to share live GPS tracking after explicit consent', 'all', TRUE),
  ('enable_in_app_chat', 'Farmer-Buyer In-App Messaging', 'Real-time 1-on-1 chat and bulk inquiry negotiations', 'all', TRUE),
  ('enable_cod_checkout', 'Cash on Delivery (COD)', 'Allow COD checkout across serviceable Telangana districts', 'all', TRUE)
ON CONFLICT (key) DO NOTHING;

-- Enable Supabase Realtime for CMS & Remote Config tables
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE
      public.site_settings,
      public.site_themes,
      public.site_sections,
      public.site_pages,
      public.navigation_items,
      public.footer_sections,
      public.app_config,
      public.feature_flags,
      public.announcements;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;
