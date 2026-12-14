-- ============================================================================
-- RythuMarket — Migration 0003: Supabase Storage Buckets & Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('profile-images', 'profile-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('category-images', 'category-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('banners', 'banners', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('review-images', 'review-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('verification-documents', 'verification-documents', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('invoices', 'invoices', FALSE, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Public buckets read policy
CREATE POLICY "Public read marketplace images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'profile-images', 'category-images', 'banners', 'review-images'));

-- Authenticated users upload to their own folder (<user_id>/...)
CREATE POLICY "Users upload own product/profile/review images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images', 'profile-images', 'review-images')
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own uploaded images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images', 'profile-images', 'review-images')
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- Admin manages category-images and banners
CREATE POLICY "Admin manages category and banner assets"
  ON storage.objects FOR ALL
  USING (bucket_id IN ('category-images', 'banners') AND public.is_admin())
  WITH CHECK (bucket_id IN ('category-images', 'banners') AND public.is_admin());

-- PRIVATE bucket: verification-documents (strictly owner + admin via signed URLs)
CREATE POLICY "Farmer uploads own verification documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'verification-documents'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Farmer or admin reads verification documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'verification-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- PRIVATE bucket: invoices (owner + admin via signed URLs)
CREATE POLICY "Owner or admin reads private invoices"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'invoices'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
