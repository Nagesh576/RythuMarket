-- ============================================================================
-- RythuMarket — DEVELOPMENT-ONLY SAMPLE PRODUCTS (Clearly Labeled)
-- Run in Supabase Dashboard → SQL Editor to populate sample Telangana produce
-- for testing Web & Mobile. Delete before commercial production launch.
-- ============================================================================

DO $$
DECLARE
  v_user_id UUID;
  v_farmer_id UUID;
  v_state_id UUID;
  v_prod_id UUID;
BEGIN
  -- Attach sample listings to the first registered user
  SELECT id INTO v_user_id FROM public.profiles ORDER BY created_at ASC LIMIT 1;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Register at least one account first (Web or Mobile), then re-run this script.';
  END IF;

  SELECT id INTO v_state_id FROM public.states WHERE code = 'TS' LIMIT 1;

  -- Ensure this user also has the farmer role & farmer_profile for testing
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'farmer')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.farmer_profiles (
    user_id, farm_name, state_id, district_id, mandal_name, village_name, pincode,
    crops_cultivated, farming_experience_years, verification_status, verified_at
  )
  VALUES (
    v_user_id,
    '[DEV SAMPLE] Telangana Rythu Collective Farm',
    v_state_id,
    (SELECT id FROM public.districts WHERE slug = 'siddipet' LIMIT 1),
    'Siddipet Rural',
    'Chinnakodur',
    '502276',
    ARRAY['Tomatoes', 'Telangana Sona Rice', 'Turmeric', 'Chillies', 'Mangoes', 'Gongura'],
    10,
    'verified',
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET verification_status = 'verified'
  RETURNING id INTO v_farmer_id;

  -- 1. Siddipet Country Tomatoes
  INSERT INTO public.products (
    farmer_id, category_id, district_id, name, name_te, slug, description,
    price, unit, available_quantity, min_order_quantity, mandal_name, village_name,
    farming_method, organic_certified, delivery_available, pickup_available, status
  ) VALUES (
    v_farmer_id,
    (SELECT id FROM public.categories WHERE slug = 'vegetables' LIMIT 1),
    (SELECT id FROM public.districts WHERE slug = 'siddipet' LIMIT 1),
    '[DEV SAMPLE] Fresh Country Tomatoes',
    'తాజా నాటు టమోటాలు',
    'dev-sample-siddipet-tomatoes',
    'Morning-harvested juicy country tomatoes direct from Siddipet fields. Chemical-free and naturally ripened.',
    38.00, 'kg', 120, 1, 'Siddipet Rural', 'Chinnakodur',
    'natural', FALSE, TRUE, TRUE, 'active'
  ) ON CONFLICT (slug) DO NOTHING RETURNING id INTO v_prod_id;
  IF v_prod_id IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, storage_path, public_url, is_primary, sort_order)
    VALUES (v_prod_id, 'dev/tomatoes.jpg', 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80', TRUE, 0);
  END IF;

  -- 2. Karimnagar Telangana Sona Rice
  v_prod_id := NULL;
  INSERT INTO public.products (
    farmer_id, category_id, district_id, name, name_te, slug, description,
    price, unit, available_quantity, min_order_quantity, mandal_name, village_name,
    farming_method, organic_certified, delivery_available, pickup_available, status
  ) VALUES (
    v_farmer_id,
    (SELECT id FROM public.categories WHERE slug = 'rice-and-paddy' LIMIT 1),
    (SELECT id FROM public.districts WHERE slug = 'karimnagar' LIMIT 1),
    '[DEV SAMPLE] Telangana Sona Rice (RNR 15048)',
    'తెలంగాణ సోనా బియ్యం',
    'dev-sample-karimnagar-sona-rice',
    'Low-GI aged Telangana Sona (RNR 15048) rice milled directly from Karimnagar paddy farms.',
    64.00, 'kg', 500, 5, 'Manakondur', 'Gattududdenapally',
    'conventional', FALSE, TRUE, TRUE, 'active'
  ) ON CONFLICT (slug) DO NOTHING RETURNING id INTO v_prod_id;
  IF v_prod_id IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, storage_path, public_url, is_primary, sort_order)
    VALUES (v_prod_id, 'dev/rice.jpg', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80', TRUE, 0);
  END IF;

  -- 3. Nizamabad Organic Turmeric
  v_prod_id := NULL;
  INSERT INTO public.products (
    farmer_id, category_id, district_id, name, name_te, slug, description,
    price, unit, available_quantity, min_order_quantity, mandal_name, village_name,
    farming_method, organic_certified, delivery_available, pickup_available, status
  ) VALUES (
    v_farmer_id,
    (SELECT id FROM public.categories WHERE slug = 'spices' LIMIT 1),
    (SELECT id FROM public.districts WHERE slug = 'nizamabad' LIMIT 1),
    '[DEV SAMPLE] Nizamabad High-Curcumin Turmeric',
    'నిజామాబాద్ పసుపు',
    'dev-sample-nizamabad-turmeric',
    'Sun-dried, farm-ground Nizamabad turmeric powder with rich aroma and high curcumin content.',
    240.00, 'kg', 80, 1, 'Armoor', 'Perkit',
    'organic', TRUE, TRUE, TRUE, 'active'
  ) ON CONFLICT (slug) DO NOTHING RETURNING id INTO v_prod_id;
  IF v_prod_id IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, storage_path, public_url, is_primary, sort_order)
    VALUES (v_prod_id, 'dev/turmeric.jpg', 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=900&q=80', TRUE, 0);
  END IF;

  -- 4. Warangal Red Chillies
  v_prod_id := NULL;
  INSERT INTO public.products (
    farmer_id, category_id, district_id, name, name_te, slug, description,
    price, unit, available_quantity, min_order_quantity, mandal_name, village_name,
    farming_method, organic_certified, delivery_available, pickup_available, status
  ) VALUES (
    v_farmer_id,
    (SELECT id FROM public.categories WHERE slug = 'spices' LIMIT 1),
    (SELECT id FROM public.districts WHERE slug = 'warangal' LIMIT 1),
    '[DEV SAMPLE] Warangal Chapata Red Chillies',
    'వరంగల్ ఎండు మిర్చి',
    'dev-sample-warangal-chillies',
    'Authentic GI-famous Warangal red chillies sun-dried at the farm for deep natural color and mild spice.',
    310.00, 'kg', 60, 1, 'Narsampet', 'Madannapet',
    'natural', FALSE, TRUE, TRUE, 'active'
  ) ON CONFLICT (slug) DO NOTHING RETURNING id INTO v_prod_id;
  IF v_prod_id IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, storage_path, public_url, is_primary, sort_order)
    VALUES (v_prod_id, 'dev/chillies.jpg', 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=900&q=80', TRUE, 0);
  END IF;

  -- 5. Khammam Banganapalli Mangoes
  v_prod_id := NULL;
  INSERT INTO public.products (
    farmer_id, category_id, district_id, name, name_te, slug, description,
    price, unit, available_quantity, min_order_quantity, mandal_name, village_name,
    farming_method, organic_certified, delivery_available, pickup_available, is_seasonal, status
  ) VALUES (
    v_farmer_id,
    (SELECT id FROM public.categories WHERE slug = 'fruits' LIMIT 1),
    (SELECT id FROM public.districts WHERE slug = 'khammam' LIMIT 1),
    '[DEV SAMPLE] Khammam Banganapalli Mangoes',
    'ఖమ్మం బంగినపల్లి మామిడి',
    'dev-sample-khammam-mangoes',
    'Carbide-free, naturally hay-ripened Banganapalli mangoes directly from Khammam orchards.',
    140.00, 'kg', 200, 2, 'Sathupalli', 'Kakarlapalli',
    'natural', FALSE, TRUE, TRUE, TRUE, 'active'
  ) ON CONFLICT (slug) DO NOTHING RETURNING id INTO v_prod_id;
  IF v_prod_id IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, storage_path, public_url, is_primary, sort_order)
    VALUES (v_prod_id, 'dev/mangoes.jpg', 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80', TRUE, 0);
  END IF;

  -- 6. Medak Fresh Gongura & Leafy Greens
  v_prod_id := NULL;
  INSERT INTO public.products (
    farmer_id, category_id, district_id, name, name_te, slug, description,
    price, unit, available_quantity, min_order_quantity, mandal_name, village_name,
    farming_method, organic_certified, delivery_available, pickup_available, status
  ) VALUES (
    v_farmer_id,
    (SELECT id FROM public.categories WHERE slug = 'leafy-vegetables' LIMIT 1),
    (SELECT id FROM public.districts WHERE slug = 'medak' LIMIT 1),
    '[DEV SAMPLE] Fresh Telangana Red Gongura',
    'తాజా ఎర్ర గోంగూర',
    'dev-sample-medak-gongura',
    'Crisp morning-cut red gongura bundles harvested fresh from Medak village farms.',
    25.00, 'bundle', 150, 2, 'Toopran', 'Kallakal',
    'organic', TRUE, TRUE, TRUE, 'active'
  ) ON CONFLICT (slug) DO NOTHING RETURNING id INTO v_prod_id;
  IF v_prod_id IS NOT NULL THEN
    INSERT INTO public.product_images (product_id, storage_path, public_url, is_primary, sort_order)
    VALUES (v_prod_id, 'dev/gongura.jpg', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=900&q=80', TRUE, 0);
  END IF;
END;
$$;
