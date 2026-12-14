export interface CategorySeed {
  slug: string;
  name: string;
  name_te: string;
  description: string;
  icon_name: string;
  sort_order: number;
}

export const DEFAULT_CATEGORIES: CategorySeed[] = [
  { slug: 'vegetables', name: 'Vegetables', name_te: 'కూరగాయలు', description: 'Farm-fresh seasonal vegetables harvested directly from Telangana fields.', icon_name: 'Carrot', sort_order: 1 },
  { slug: 'fruits', name: 'Fruits', name_te: 'పండ్లు', description: 'Naturally ripened orchard fruits direct from local growers.', icon_name: 'Apple', sort_order: 2 },
  { slug: 'rice-and-paddy', name: 'Rice and Paddy', name_te: 'బియ్యం మరియు వరి', description: 'Telangana Sona, BPT, and heritage paddy varieties direct from mills and farms.', icon_name: 'Wheat', sort_order: 3 },
  { slug: 'millets', name: 'Millets', name_te: 'చిరుధాన్యాలు', description: 'Nutrient-rich jowar, bajra, ragi, foxtail, and korra millets.', icon_name: 'Sprout', sort_order: 4 },
  { slug: 'pulses', name: 'Pulses', name_te: 'పప్పుధాన్యాలు', description: 'Red gram, green gram, black gram, and Bengal gram from local farms.', icon_name: 'Bean', sort_order: 5 },
  { slug: 'grains-and-cereals', name: 'Grains and Cereals', name_te: 'ధాన్యాలు', description: 'Maize, wheat, and whole grains for households and wholesale buyers.', icon_name: 'Grain', sort_order: 6 },
  { slug: 'spices', name: 'Spices', name_te: 'సుగంధ ద్రవ్యాలు', description: 'Nizamabad turmeric, Warangal chillies, coriander, and aromatic farm spices.', icon_name: 'Flame', sort_order: 7 },
  { slug: 'leafy-vegetables', name: 'Leafy Vegetables', name_te: 'ఆకుకూరలు', description: 'Gongura, palak, thotakura, and fresh greens harvested every morning.', icon_name: 'Leaf', sort_order: 8 },
  { slug: 'flowers', name: 'Flowers', name_te: 'పువ్వులు', description: 'Fresh marigold, jasmine, chrysanthemum, and festive flowers.', icon_name: 'Flower2', sort_order: 9 },
  { slug: 'oilseeds', name: 'Oilseeds', name_te: 'నూనె గింజలు', description: 'Groundnut, sesame, sunflower, and castor seeds from Telangana farmers.', icon_name: 'Droplets', sort_order: 10 },
  { slug: 'dairy-products', name: 'Dairy Products', name_te: 'పాల ఉత్పత్తులు', description: 'Farm-fresh milk, ghee, paneer, and curd from local dairy farmers.', icon_name: 'Milk', sort_order: 11 },
  { slug: 'honey', name: 'Honey', name_te: 'తేనె', description: 'Raw forest and farm honey harvested ethically from apiaries.', icon_name: 'Hexagon', sort_order: 12 },
  { slug: 'organic-products', name: 'Organic Products', name_te: 'సేంద్రీయ ఉత్పత్తులు', description: 'Verified chemical-free organic produce with certification documentation.', icon_name: 'ShieldCheck', sort_order: 13 },
  { slug: 'seeds-and-saplings', name: 'Seeds and Saplings', name_te: 'విత్తనాలు మరియు మొక్కలు', description: 'Quality agricultural seeds and nursery saplings for cultivation.', icon_name: 'TreePine', sort_order: 14 },
  { slug: 'other-agricultural-products', name: 'Other Agricultural Products', name_te: 'ఇతర వ్యవసాయ ఉత్పత్తులు', description: 'Jaggery, tamarind, cotton, fodder, and allied farm produce.', icon_name: 'Package', sort_order: 15 },
];
