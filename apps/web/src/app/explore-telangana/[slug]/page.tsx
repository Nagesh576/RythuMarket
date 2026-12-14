import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, BadgeCheck, MapPin, Sprout } from 'lucide-react';
import { findDistrictBySlug, TELANGANA_DISTRICTS } from '@rythumarket/shared';
import type { FarmerProfile, Product } from '@rythumarket/types';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { ProductCard } from '@/components/marketplace/ProductCard';

export function generateStaticParams() {
  return TELANGANA_DISTRICTS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const district = findDistrictBySlug(slug);
  if (!district) return { title: 'District Not Found' };
  return {
    title: `${district.name} Farmers & Fresh Produce Marketplace`,
    description: `Buy fresh vegetables, fruits, grains, and spices directly from verified farmers in ${district.name} (${district.name_te}), Telangana on RythuMarket.`,
  };
}

export default async function DistrictDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const district = findDistrictBySlug(slug);
  if (!district) notFound();

  const supabase = await getSupabaseServerClient();
  let products: Product[] = [];
  let farmers: FarmerProfile[] = [];

  if (supabase) {
    const { data: distRow } = await supabase
      .from('districts')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (distRow?.id) {
      const [prodRes, farmRes] = await Promise.all([
        supabase
          .from('products')
          .select(
            `*, images:product_images(*), category:categories(*), district:districts(*), farmer:farmer_profiles(*, profile:profiles(id, full_name))`
          )
          .eq('district_id', distRow.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(24),
        supabase
          .from('farmer_profiles')
          .select('*, profile:profiles(id, full_name, avatar_url)')
          .eq('district_id', distRow.id)
          .limit(12),
      ]);
      products = (prodRes.data ?? []) as Product[];
      farmers = (farmRes.data ?? []) as FarmerProfile[];
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/explore-telangana"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All 33 Telangana Districts
      </Link>

      <div className="mt-5 rounded-3xl bg-gradient-to-r from-forest-dark to-forest p-8 text-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-harvest">
              <MapPin className="h-3.5 w-3.5" /> {district.code} • {district.region} Telangana
            </span>
            <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-4xl">
              {district.name} <span className="font-telugu text-forest-soft">({district.name_te})</span>
            </h1>
            <p className="mt-1.5 text-sm text-forest-soft/90">
              Headquarters: {district.headquarters} • Direct Farm-to-Home Marketplace
            </p>
          </div>
          <div className="flex gap-4">
            <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur">
              <p className="font-heading text-2xl font-bold text-harvest">{farmers.length}</p>
              <p className="text-xs text-forest-soft">Farmers</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur">
              <p className="font-heading text-2xl font-bold text-white">{products.length}</p>
              <p className="text-xs text-forest-soft">Products</p>
            </div>
          </div>
        </div>
      </div>

      {/* Products in this District */}
      <section className="mt-10">
        <h2 className="font-heading text-2xl font-bold text-forest-dark dark:text-white">
          Available Produce in {district.name}
        </h2>

        {products.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border border-dashed border-forest/25 bg-white p-10 text-center dark:bg-[#102117]">
            <Sprout className="mx-auto h-10 w-10 text-forest" />
            <h3 className="mt-3 font-heading text-lg font-bold text-ink dark:text-white">
              Be the First Farmer from {district.name} on RythuMarket!
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-sm text-ink/65 dark:text-gray-400">
              No farmers have listed produce in {district.name} ({district.name_te}) yet. Register today to sell your harvest directly to local households, restaurants, and bulk buyers.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`/register?role=farmer&district=${district.slug}`}
                className="rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
              >
                Register as a {district.name} Farmer
              </Link>
              <Link
                href="/marketplace"
                className="rounded-full border border-forest/25 px-6 py-2.5 text-sm font-semibold text-forest-dark hover:bg-forest-soft"
              >
                Browse Nearby Districts
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Registered Farmers in District */}
      {farmers.length > 0 && (
        <section className="mt-12">
          <h2 className="font-heading text-2xl font-bold text-forest-dark dark:text-white">
            Farmers in {district.name}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {farmers.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-forest/15 bg-white p-5 shadow-sm dark:bg-[#102117]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-ink dark:text-white">{f.farm_name}</h3>
                  {f.verification_status === 'verified' && (
                    <BadgeCheck className="h-5 w-5 text-forest-light" />
                  )}
                </div>
                <p className="mt-1 text-xs text-ink/60">
                  {f.mandal_name ? `${f.mandal_name} Mandal` : district.name}
                  {f.village_name ? ` • ${f.village_name}` : ''}
                </p>
                {f.crops_cultivated.length > 0 && (
                  <p className="mt-2 text-xs text-forest">
                    Crops: {f.crops_cultivated.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
