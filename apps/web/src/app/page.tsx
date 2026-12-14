import { HomeClient } from '@/components/home/HomeClient';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import type { FarmerProfile, MarketPrice, Product } from '@rythumarket/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = await getSupabaseServerClient();

  let freshProducts: Product[] = [];
  let verifiedFarmers: FarmerProfile[] = [];
  let marketPrices: MarketPrice[] = [];
  let farmerCount = 0;
  let activeProductCount = 0;

  if (supabase) {
    const [productsRes, farmersRes, pricesRes, farmerCountRes, productCountRes] =
      await Promise.all([
        supabase
          .from('products')
          .select(
            `*, images:product_images(*), category:categories(*), district:districts(*), farmer:farmer_profiles(*, profile:profiles(id, full_name, avatar_url))`
          )
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('farmer_profiles')
          .select('*, district:districts(*), profile:profiles(id, full_name, avatar_url)')
          .eq('verification_status', 'verified')
          .limit(4),
        supabase
          .from('market_prices')
          .select('*, district:districts(*)')
          .order('price_date', { ascending: false })
          .limit(6),
        supabase.from('farmer_profiles').select('id', { count: 'exact', head: true }),
        supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active'),
      ]);

    freshProducts = (productsRes.data ?? []) as Product[];
    verifiedFarmers = (farmersRes.data ?? []) as FarmerProfile[];
    marketPrices = (pricesRes.data ?? []) as MarketPrice[];
    farmerCount = farmerCountRes.count ?? 0;
    activeProductCount = productCountRes.count ?? 0;
  }

  return (
    <HomeClient
      freshProducts={freshProducts}
      verifiedFarmers={verifiedFarmers}
      marketPrices={marketPrices}
      stats={{
        districtCount: 33,
        categoryCount: 15,
        farmerCount,
        activeProductCount,
      }}
    />
  );
}
