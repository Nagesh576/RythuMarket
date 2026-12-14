import type { SupabaseClient } from '@supabase/supabase-js';
import type { Category, District, MarketPrice, Product } from '@rythumarket/types';

export interface ProductFilterParams {
  search?: string;
  categorySlug?: string;
  categoryId?: string;
  districtSlug?: string;
  districtId?: string;
  minPrice?: number;
  maxPrice?: number;
  verifiedOnly?: boolean;
  organicOnly?: boolean;
  inStockOnly?: boolean;
  minRating?: number;
  sortBy?: 'latest' | 'price_asc' | 'price_desc' | 'rating';
  page?: number;
  pageSize?: number;
}

export async function fetchTelanganaDistricts(client: SupabaseClient): Promise<District[]> {
  const { data, error } = await client
    .from('districts')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as District[];
}

export async function fetchCategories(client: SupabaseClient): Promise<Category[]> {
  const { data, error } = await client
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function fetchMarketplaceProducts(
  client: SupabaseClient,
  filters: ProductFilterParams = {}
): Promise<{ items: Product[]; total: number }> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('products')
    .select(
      `
      *,
      images:product_images(*),
      category:categories(*),
      district:districts(*),
      farmer:farmer_profiles(*, profile:profiles(id, full_name, avatar_url))
    `,
      { count: 'exact' }
    )
    .eq('status', 'active');

  if (filters.search?.trim()) {
    query = query.textSearch('search_vector', filters.search.trim(), {
      type: 'websearch',
      config: 'english',
    });
  }
  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }
  if (filters.districtId) {
    query = query.eq('district_id', filters.districtId);
  }
  if (typeof filters.minPrice === 'number') {
    query = query.gte('price', filters.minPrice);
  }
  if (typeof filters.maxPrice === 'number') {
    query = query.lte('price', filters.maxPrice);
  }
  if (filters.organicOnly) {
    query = query.eq('organic_certified', true);
  }
  if (filters.inStockOnly) {
    query = query.gt('available_quantity', 0);
  }
  if (typeof filters.minRating === 'number') {
    query = query.gte('rating_avg', filters.minRating);
  }

  switch (filters.sortBy) {
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'rating':
      query = query.order('rating_avg', { ascending: false });
      break;
    case 'latest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw error;

  let items = (data ?? []) as Product[];
  if (filters.verifiedOnly) {
    items = items.filter((p) => p.farmer?.verification_status === 'verified');
  }

  return { items, total: count ?? items.length };
}

export async function fetchMarketPrices(
  client: SupabaseClient,
  districtId?: string
): Promise<MarketPrice[]> {
  let query = client
    .from('market_prices')
    .select('*, district:districts(*)')
    .order('price_date', { ascending: false })
    .limit(100);

  if (districtId) {
    query = query.eq('district_id', districtId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as MarketPrice[];
}
