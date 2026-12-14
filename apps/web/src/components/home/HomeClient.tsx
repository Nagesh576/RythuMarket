'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sprout,
  Store,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import type { FarmerProfile, MarketPrice, Product } from '@rythumarket/types';
import { DEFAULT_CATEGORIES, TELANGANA_DISTRICTS, formatINR } from '@rythumarket/shared';
import { useApp } from '@/components/providers/AppProviders';
import { ProductCard } from '@/components/marketplace/ProductCard';

interface HomeClientProps {
  freshProducts: Product[];
  verifiedFarmers: FarmerProfile[];
  marketPrices: MarketPrice[];
  stats: {
    districtCount: number;
    categoryCount: number;
    farmerCount: number;
    activeProductCount: number;
  };
}

const FAQS = [
  {
    q: 'How does RythuMarket eliminate middlemen?',
    a: 'Farmers list their own harvest, set their own prices, and receive orders directly from households, restaurants, and bulk buyers across Telangana.',
  },
  {
    q: 'Are all 33 districts of Telangana supported?',
    a: 'Yes. Every district from Adilabad to Yadadri Bhuvanagiri is preloaded and searchable. Farmers from any mandal or village can register and start selling.',
  },
  {
    q: 'How do payments and Cash on Delivery work?',
    a: 'Online payments are securely processed via Razorpay (UPI, cards, net banking) with server-side signature verification. Cash on Delivery is also supported where enabled.',
  },
  {
    q: 'Does the mobile app stay in sync with the website?',
    a: 'Yes. Both the Next.js website and the React Native Expo mobile app share the exact same Supabase PostgreSQL database and Realtime channels.',
  },
];

export function HomeClient({
  freshProducts,
  verifiedFarmers,
  marketPrices,
  stats,
}: HomeClientProps) {
  const { language, t } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  return (
    <div className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-dark via-forest to-[#1e7a41] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #DCFCE7 0%, transparent 45%), radial-gradient(circle at 80% 70%, #F59E0B 0%, transparent 45%)',
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-forest-soft backdrop-blur">
              <Sprout className="h-4 w-4 text-harvest" />
              {t.hero.badge}
            </span>

            <h1 className="mt-6 font-heading text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {t.hero.headline}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-forest-soft/90 sm:text-lg">
              {t.hero.subheading}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 rounded-full bg-harvest px-6 py-3.5 text-sm font-bold text-forest-dark shadow-lg transition hover:bg-amber-400"
              >
                {t.hero.shopFresh}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register?role=farmer"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-forest-dark shadow-lg transition hover:bg-forest-soft"
              >
                {t.hero.startSelling}
              </Link>
              <Link
                href="/explore-telangana"
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 text-harvest" />
                {t.hero.exploreDistrict}
              </Link>
            </div>

            {/* Real Database Counters (Zero Fabricated Numbers) */}
            <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/15 pt-8 sm:grid-cols-4">
              <div>
                <p className="font-heading text-2xl font-bold text-harvest">{stats.districtCount}</p>
                <p className="text-xs text-forest-soft/80">Telangana Districts</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-white">{stats.categoryCount}</p>
                <p className="text-xs text-forest-soft/80">Produce Categories</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-white">{stats.farmerCount}</p>
                <p className="text-xs text-forest-soft/80">Registered Farmers</p>
              </div>
              <div>
                <p className="font-heading text-2xl font-bold text-white">{stats.activeProductCount}</p>
                <p className="text-xs text-forest-soft/80">Active Listings</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=1000&q=80"
                alt="Fresh Indian agricultural produce directly from Telangana farms"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/95 p-3 text-forest-dark shadow">
                  <p className="text-xs font-semibold text-forest">Direct Farm Pricing</p>
                  <p className="mt-0.5 text-[11px] text-ink/70">Farmers set their own fair prices</p>
                </div>
                <div className="rounded-xl bg-white/95 p-3 text-forest-dark shadow">
                  <p className="text-xs font-semibold text-forest">Real-Time Sync</p>
                  <p className="mt-0.5 text-[11px] text-ink/70">Web + Android + iOS unified</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* BROWSE BY CATEGORY */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-forest-dark sm:text-3xl dark:text-white">
              {t.sections.browseByCategory}
            </h2>
            <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
              15 agricultural categories preloaded for Telangana growers and buyers
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
          >
            {t.actions.viewAll} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
          {DEFAULT_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/marketplace?category=${cat.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-forest/10 bg-white p-4 shadow-card transition hover:-translate-y-1 hover:border-forest/30 hover:shadow-soft dark:border-forest-light/15 dark:bg-[#102117]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest-dark transition group-hover:bg-forest group-hover:text-white">
                <Sprout className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <h3 className="font-heading text-sm font-semibold text-ink dark:text-white">
                  {language === 'te' ? cat.name_te : cat.name}
                </h3>
                <p className="mt-0.5 text-[11px] text-ink/55 dark:text-gray-400">
                  {language === 'te' ? cat.name : cat.name_te}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FRESH ARRIVALS (REAL DATABASE PRODUCTS) */}
      <section className="bg-forest-soft/35 py-16 dark:bg-[#0f1e15]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-forest-dark sm:text-3xl dark:text-white">
                {t.sections.freshArrivals}
              </h2>
              <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
                Live listings uploaded by Telangana farmers via web and mobile app
              </p>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
            >
              Open Full Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {freshProducts.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {freshProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-dashed border-forest/25 bg-white p-10 text-center dark:bg-[#102117]">
              <Sprout className="mx-auto h-10 w-10 text-forest" />
              <h3 className="mt-3 font-heading text-lg font-semibold text-ink dark:text-white">
                Ready for Your First Harvest Listing
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-sm text-ink/65 dark:text-gray-400">
                RythuMarket displays only live database listings — no fake placeholder products. Connect your Supabase project and register as a farmer to publish your first crop.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/register?role=farmer"
                  className="rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
                >
                  Register as a Farmer
                </Link>
                <Link
                  href="/explore-telangana"
                  className="rounded-full border border-forest/25 px-6 py-2.5 text-sm font-semibold text-forest-dark hover:bg-forest-soft"
                >
                  Explore All 33 Districts
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* EXPLORE ALL 33 DISTRICTS OF TELANGANA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-forest-dark sm:text-3xl dark:text-white">
              {t.sections.exploreAllDistricts}
            </h2>
            <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
              Every Telangana district is selectable by default — discover local farmers or be the first to sell in your district
            </p>
          </div>
          <Link
            href="/explore-telangana"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
          >
            Interactive District Map <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {TELANGANA_DISTRICTS.slice(0, 12).map((dist) => (
            <Link
              key={dist.slug}
              href={`/explore-telangana/${dist.slug}`}
              className="rounded-2xl border border-forest/10 bg-white p-3.5 shadow-sm transition hover:border-forest hover:bg-forest-soft/40 dark:border-forest-light/15 dark:bg-[#102117]"
            >
              <p className="font-heading text-sm font-semibold text-forest-dark dark:text-forest-soft">
                {language === 'te' ? dist.name_te : dist.name}
              </p>
              <p className="mt-0.5 text-[11px] text-ink/55 dark:text-gray-400">
                {language === 'te' ? dist.name : dist.name_te}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/explore-telangana"
            className="inline-flex items-center gap-2 rounded-full border border-forest/25 bg-white px-6 py-2.5 text-sm font-semibold text-forest-dark shadow-sm transition hover:bg-forest-soft dark:bg-[#102117] dark:text-forest-soft"
          >
            View All 33 Telangana Districts <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* TODAY'S MARKET PRICES PREVIEW */}
      <section className="border-y border-forest/10 bg-white py-16 dark:bg-[#0e1b13]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-forest-dark sm:text-3xl dark:text-white">
                {t.sections.todaysMarketPrices}
              </h2>
              <p className="mt-1 text-sm text-ink/65 dark:text-gray-400">
                Official AGMARKNET / Government mandi benchmark prices — clearly separated from direct farmer selling prices
              </p>
            </div>
            <Link
              href="/market-prices"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
            >
              Full Mandi Price Board <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {marketPrices.length > 0 ? (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-forest/15">
              <table className="w-full text-left text-sm">
                <thead className="bg-forest-soft/60 text-xs uppercase text-forest-dark">
                  <tr>
                    <th className="px-4 py-3">Crop</th>
                    <th className="px-4 py-3">Mandi</th>
                    <th className="px-4 py-3">Min</th>
                    <th className="px-4 py-3">Max</th>
                    <th className="px-4 py-3">Modal</th>
                    <th className="px-4 py-3">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest/10">
                  {marketPrices.slice(0, 6).map((mp) => (
                    <tr key={mp.id}>
                      <td className="px-4 py-3 font-medium">{mp.crop_name}</td>
                      <td className="px-4 py-3">{mp.mandi_name}</td>
                      <td className="px-4 py-3">{formatINR(mp.min_price)}</td>
                      <td className="px-4 py-3">{formatINR(mp.max_price)}</td>
                      <td className="px-4 py-3 font-semibold text-forest">{formatINR(mp.modal_price)}</td>
                      <td className="px-4 py-3 text-xs text-ink/60">{mp.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-amber-200 bg-harvest-soft/40 p-5 text-sm text-ink dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-100">
              <TrendingUp className="h-6 w-6 shrink-0 text-harvest" />
              <div>
                <p className="font-semibold">Live Government Mandi Feed Status</p>
                <p className="mt-0.5 text-xs opacity-80">{t.emptyStates.marketDataUnavailable}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* VERIFIED FARMERS + HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-forest-dark sm:text-3xl dark:text-white">
            {t.sections.howItWorks}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-ink/65 dark:text-gray-400">
            Designed to be simple, fast, and accessible in both Telugu and English.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Store,
              title: '1. Farmers List Fresh Harvest',
              desc: 'Farmers across Telangana upload produce photos, set their own price & bulk tiers, and choose delivery or farm pickup.',
            },
            {
              icon: ShieldCheck,
              title: '2. Buyers Order Transparently',
              desc: 'Households, hotels, and wholesalers filter by district, compare prices, chat with farmers, and pay securely via Razorpay or COD.',
            },
            {
              icon: Truck,
              title: '3. Direct Delivery or Pickup',
              desc: 'Track real-time order status across web and mobile with farmer self-delivery, pickup, or registered delivery partners.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-forest/10 bg-white p-7 shadow-card dark:border-forest-light/15 dark:bg-[#102117]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-soft text-forest-dark">
                <item.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-ink dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70 dark:text-gray-300">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Verified Farmers Strip */}
        {verifiedFarmers.length > 0 && (
          <div className="mt-16">
            <h3 className="font-heading text-xl font-bold text-forest-dark dark:text-white">
              {t.sections.verifiedFarmers}
            </h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {verifiedFarmers.map((farmer) => (
                <div
                  key={farmer.id}
                  className="rounded-2xl border border-forest/15 bg-white p-4 shadow-sm dark:bg-[#102117]"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-heading font-semibold text-ink dark:text-white">
                      {farmer.farm_name}
                    </p>
                    <BadgeCheck className="h-5 w-5 text-forest-light" />
                  </div>
                  <p className="mt-1 text-xs text-ink/60">
                    {farmer.district?.name ?? 'Telangana'} • {farmer.crops_cultivated.slice(0, 3).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* MOBILE APP DOWNLOAD BANNER */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl bg-gradient-to-r from-forest-dark to-forest p-8 text-white shadow-soft sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-harvest">
              <Smartphone className="h-3.5 w-3.5" /> Android & iOS (Expo React Native)
            </span>
            <h2 className="mt-4 font-heading text-2xl font-bold sm:text-3xl">
              {t.sections.downloadApp}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-soft/90">
              Capture crop photos directly from your farm camera, receive instant order push notifications, and manage deliveries on the go — synchronized in real time with the RythuMarket website.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="rounded-full bg-harvest px-6 py-3 text-sm font-bold text-forest-dark hover:bg-amber-400"
              >
                Get Started on Web & Mobile
              </Link>
              <Link
                href="/about"
                className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Learn More
              </Link>
            </div>
          </div>
          <div className="flex justify-center lg:col-span-4">
            <div className="flex h-36 w-36 items-center justify-center rounded-3xl border border-white/20 bg-white/10 backdrop-blur">
              <Users className="h-16 w-16 text-forest-soft" />
            </div>
          </div>
        </div>
      </section>

      {/* EXPANDABLE FAQ & NEWSLETTER */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-heading text-2xl font-bold text-forest-dark dark:text-white">
              {t.sections.faq}
            </h2>
            <div className="mt-5 space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="overflow-hidden rounded-2xl border border-forest/15 bg-white dark:border-forest-light/15 dark:bg-[#102117]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-ink dark:text-white"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-forest transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <p className="border-t border-forest/10 px-5 py-3.5 text-sm text-ink/70 dark:text-gray-300">
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-forest/15 bg-forest-soft/50 p-7 dark:border-forest-light/20 dark:bg-[#102117]">
              <h3 className="font-heading text-xl font-bold text-forest-dark dark:text-white">
                {t.sections.newsletter}
              </h3>
              <p className="mt-2 text-sm text-ink/70 dark:text-gray-300">
                Receive weekly seasonal crop availability across Telangana districts and official AGMARKNET price updates.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newsletterEmail.trim()) setNewsletterSaved(true);
                }}
                className="mt-5 space-y-3"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-forest/20 bg-white px-4 py-3 text-sm text-ink outline-none focus:border-forest dark:bg-[#0b1610] dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white transition hover:bg-forest-dark"
                >
                  Subscribe
                </button>
                {newsletterSaved && (
                  <p className="text-xs font-medium text-forest">
                    Thank you! You are subscribed to RythuMarket Telangana updates.
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
