-- ============================================================================
-- RythuMarket — Migration 0004: Default Seed (Telangana 33 Districts & 15 Categories)
-- ============================================================================

-- 1. Default Country & State: India -> Telangana
INSERT INTO public.states (country_code, country_name, code, name, name_te, is_default, is_active)
VALUES ('IN', 'India', 'TS', 'Telangana', 'తెలంగాణ', TRUE, TRUE)
ON CONFLICT (code) DO UPDATE
SET is_default = TRUE, is_active = TRUE;

-- 2. All 33 Telangana Districts (preloaded by default)
WITH ts AS (SELECT id FROM public.states WHERE code = 'TS' LIMIT 1)
INSERT INTO public.districts (state_id, code, name, name_te, slug, headquarters, latitude, longitude, location, is_active)
SELECT
  ts.id,
  d.code,
  d.name,
  d.name_te,
  d.slug,
  d.headquarters,
  d.latitude,
  d.longitude,
  ST_SetSRID(ST_MakePoint(d.longitude, d.latitude), 4326)::geography,
  TRUE
FROM ts
CROSS JOIN (
  VALUES
    ('TS-ADB', 'Adilabad', 'ఆదిలాబాద్', 'adilabad', 'Adilabad', 19.6641, 78.5320),
    ('TS-BDK', 'Bhadradri Kothagudem', 'భద్రాద్రి కొత్తగూడెం', 'bhadradri-kothagudem', 'Kothagudem', 17.5544, 80.6197),
    ('TS-HNK', 'Hanumakonda', 'హనుమకొండ', 'hanumakonda', 'Hanumakonda', 18.0001, 79.5581),
    ('TS-HYD', 'Hyderabad', 'హైదరాబాద్', 'hyderabad', 'Hyderabad', 17.3850, 78.4867),
    ('TS-JGT', 'Jagtial', 'జగిత్యాల', 'jagtial', 'Jagtial', 18.7895, 78.9120),
    ('TS-JGN', 'Jangaon', 'జనగామ', 'jangaon', 'Jangaon', 17.7265, 79.1520),
    ('TS-JSB', 'Jayashankar Bhupalpally', 'జయశంకర్ భూపాలపల్లి', 'jayashankar-bhupalpally', 'Bhupalpally', 18.4357, 79.8606),
    ('TS-JGD', 'Jogulamba Gadwal', 'జోగులాంబ గద్వాల', 'jogulamba-gadwal', 'Gadwal', 16.2336, 77.8081),
    ('TS-KMR', 'Kamareddy', 'కామారెడ్డి', 'kamareddy', 'Kamareddy', 18.3204, 78.3420),
    ('TS-KRM', 'Karimnagar', 'కరీంనగర్', 'karimnagar', 'Karimnagar', 18.4386, 79.1288),
    ('TS-KHM', 'Khammam', 'ఖమ్మం', 'khammam', 'Khammam', 17.2473, 80.1514),
    ('TS-KBA', 'Kumuram Bheem Asifabad', 'కుమురం భీమ్ ఆసిఫాబాద్', 'kumuram-bheem-asifabad', 'Asifabad', 19.3586, 79.2882),
    ('TS-MBD', 'Mahabubabad', 'మహబూబాబాద్', 'mahabubabad', 'Mahabubabad', 17.5978, 80.0020),
    ('TS-MBN', 'Mahabubnagar', 'మహబూబ్‌నగర్', 'mahabubnagar', 'Mahabubnagar', 16.7488, 78.0035),
    ('TS-MCL', 'Mancherial', 'మంచిర్యాల', 'mancherial', 'Mancherial', 18.8756, 79.4591),
    ('TS-MDK', 'Medak', 'మెదక్', 'medak', 'Medak', 18.0453, 78.2608),
    ('TS-MDL', 'Medchal–Malkajgiri', 'మేడ్చల్–మల్కాజ్‌గిరి', 'medchal-malkajgiri', 'Shamirpet', 17.5378, 78.5736),
    ('TS-MLG', 'Mulugu', 'ములుగు', 'mulugu', 'Mulugu', 18.1924, 79.9434),
    ('TS-NGK', 'Nagarkurnool', 'నాగర్‌కర్నూల్', 'nagarkurnool', 'Nagarkurnool', 16.4843, 78.3238),
    ('TS-NLG', 'Nalgonda', 'నల్గొండ', 'nalgonda', 'Nalgonda', 17.0575, 79.2684),
    ('TS-NRP', 'Narayanpet', 'నారాయణపేట', 'narayanpet', 'Narayanpet', 16.7441, 77.4962),
    ('TS-NRM', 'Nirmal', 'నిర్మల్', 'nirmal', 'Nirmal', 19.0964, 78.3430),
    ('TS-NZB', 'Nizamabad', 'నిజామాబాద్', 'nizamabad', 'Nizamabad', 18.6725, 78.0941),
    ('TS-PDP', 'Peddapalli', 'పెద్దపల్లి', 'peddapalli', 'Peddapalli', 18.6156, 79.3812),
    ('TS-RJS', 'Rajanna Sircilla', 'రాజన్న సిరిసిల్ల', 'rajanna-sircilla', 'Sircilla', 18.3892, 78.8091),
    ('TS-RRD', 'Rangareddy', 'రంగారెడ్డి', 'rangareddy', 'Kongara Kalan', 17.2403, 78.5750),
    ('TS-SRD', 'Sangareddy', 'సంగారెడ్డి', 'sangareddy', 'Sangareddy', 17.6140, 78.0816),
    ('TS-SDP', 'Siddipet', 'సిద్దిపేట', 'siddipet', 'Siddipet', 18.1019, 78.8520),
    ('TS-SRP', 'Suryapet', 'సూర్యాపేట', 'suryapet', 'Suryapet', 17.1353, 79.6236),
    ('TS-VKB', 'Vikarabad', 'వికారాబాద్', 'vikarabad', 'Vikarabad', 17.3382, 77.9048),
    ('TS-WNP', 'Wanaparthy', 'వనపర్తి', 'wanaparthy', 'Wanaparthy', 16.3610, 78.0628),
    ('TS-WGL', 'Warangal', 'వరంగల్', 'warangal', 'Warangal', 17.9689, 79.5941),
    ('TS-YBG', 'Yadadri Bhuvanagiri', 'యాదాద్రి భువనగిరి', 'yadadri-bhuvanagiri', 'Bhongir', 17.5150, 78.8882)
) AS d(code, name, name_te, slug, headquarters, latitude, longitude)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name, name_te = EXCLUDED.name_te, headquarters = EXCLUDED.headquarters;

-- 3. Default 15 Product Categories
INSERT INTO public.categories (name, name_te, slug, description, icon_name, sort_order, is_active)
VALUES
  ('Vegetables', 'కూరగాయలు', 'vegetables', 'Farm-fresh seasonal vegetables harvested directly from Telangana fields.', 'Carrot', 1, TRUE),
  ('Fruits', 'పండ్లు', 'fruits', 'Naturally ripened orchard fruits direct from local growers.', 'Apple', 2, TRUE),
  ('Rice and Paddy', 'బియ్యం మరియు వరి', 'rice-and-paddy', 'Telangana Sona, BPT, and heritage paddy varieties direct from mills and farms.', 'Wheat', 3, TRUE),
  ('Millets', 'చిరుధాన్యాలు', 'millets', 'Nutrient-rich jowar, bajra, ragi, foxtail, and korra millets.', 'Sprout', 4, TRUE),
  ('Pulses', 'పప్పుధాన్యాలు', 'pulses', 'Red gram, green gram, black gram, and Bengal gram from local farms.', 'Bean', 5, TRUE),
  ('Grains and Cereals', 'ధాన్యాలు', 'grains-and-cereals', 'Maize, wheat, and whole grains for households and wholesale buyers.', 'Grain', 6, TRUE),
  ('Spices', 'సుగంధ ద్రవ్యాలు', 'spices', 'Nizamabad turmeric, Warangal chillies, coriander, and aromatic farm spices.', 'Flame', 7, TRUE),
  ('Leafy Vegetables', 'ఆకుకూరలు', 'leafy-vegetables', 'Gongura, palak, thotakura, and fresh greens harvested every morning.', 'Leaf', 8, TRUE),
  ('Flowers', 'పువ్వులు', 'flowers', 'Fresh marigold, jasmine, chrysanthemum, and festive flowers.', 'Flower2', 9, TRUE),
  ('Oilseeds', 'నూనె గింజలు', 'oilseeds', 'Groundnut, sesame, sunflower, and castor seeds from Telangana farmers.', 'Droplets', 10, TRUE),
  ('Dairy Products', 'పాల ఉత్పత్తులు', 'dairy-products', 'Farm-fresh milk, ghee, paneer, and curd from local dairy farmers.', 'Milk', 11, TRUE),
  ('Honey', 'తేనె', 'honey', 'Raw forest and farm honey harvested ethically from apiaries.', 'Hexagon', 12, TRUE),
  ('Organic Products', 'సేంద్రీయ ఉత్పత్తులు', 'organic-products', 'Verified chemical-free organic produce with certification documentation.', 'ShieldCheck', 13, TRUE),
  ('Seeds and Saplings', 'విత్తనాలు మరియు మొక్కలు', 'seeds-and-saplings', 'Quality agricultural seeds and nursery saplings for cultivation.', 'TreePine', 14, TRUE),
  ('Other Agricultural Products', 'ఇతర వ్యవసాయ ఉత్పత్తులు', 'other-agricultural-products', 'Jaggery, tamarind, cotton, fodder, and allied farm produce.', 'Package', 15, TRUE)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, name_te = EXCLUDED.name_te, sort_order = EXCLUDED.sort_order;

-- 4. Default Platform Settings
INSERT INTO public.app_settings (key, value, description)
VALUES
  ('platform_commission', '{"rate": 2.5, "currency": "INR"}'::jsonb, 'Default platform commission percentage applied to farmer suborders'),
  ('default_region', '{"country": "India", "state": "Telangana", "state_code": "TS"}'::jsonb, 'Default geographical configuration'),
  ('delivery_config', '{"free_delivery_threshold": 1000, "self_delivery_fee": 30, "partner_delivery_fee": 40}'::jsonb, 'Default delivery pricing rules')
ON CONFLICT (key) DO NOTHING;
