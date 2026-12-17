'use client';

import Link from 'next/link';
import { MapPin, Mail, Phone, ShieldCheck, Smartphone } from 'lucide-react';
import { RythuLogo } from '@/components/brand/RythuLogo';
import { useApp } from '@/components/providers/AppProviders';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="border-t border-forest/15 bg-forest-dark text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <RythuLogo inverted />
            <p className="text-sm leading-relaxed text-forest-soft/85">
              {t.brand.tagline} Connecting farmers across all 33 districts of Telangana directly with families, retailers, restaurants, and bulk buyers.
            </p>
            <div className="flex items-center gap-2 text-xs text-forest-soft/80">
              <MapPin className="h-4 w-4 text-harvest" />
              <span>Telangana, India • All 33 Districts</span>
            </div>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-harvest">
              Marketplace
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-forest-soft/85">
              <li><Link href="/marketplace" className="hover:text-white">Browse Products</Link></li>
              <li><Link href="/explore-telangana" className="hover:text-white">Explore 33 Districts</Link></li>
              <li><Link href="/farmers" className="hover:text-white">Verified Farmers</Link></li>
              <li><Link href="/market-prices" className="hover:text-white">AGMARKNET Mandi Prices</Link></li>
              <li><Link href="/register?role=farmer" className="hover:text-white">Sell as a Farmer</Link></li>
              <li><Link href="/register?role=delivery_partner" className="hover:text-white">Join as Delivery Partner</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-harvest">
              Policies & Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-forest-soft/85">
              <li><Link href="/legal/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/legal/terms" className="hover:text-white">Terms & Conditions</Link></li>
              <li><Link href="/legal/cancellation-policy" className="hover:text-white">Cancellation Policy</Link></li>
              <li><Link href="/legal/refund-policy" className="hover:text-white">Refund Policy</Link></li>
              <li><Link href="/legal/shipping-policy" className="hover:text-white">Shipping & Pickup Policy</Link></li>
              <li><Link href="/legal/farmer-agreement" className="hover:text-white">Farmer Agreement</Link></li>
              <li><Link href="/contact" className="hover:text-white">Grievance & Support</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-harvest">
              Support & Mobile App
            </h3>
            <div className="space-y-2 text-sm text-forest-soft/85">
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-forest-light" /> rythumarket07@gmail.com</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-forest-light" /> Telangana Farmer Helpline</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-forest-light" /> Verified Razorpay & Supabase RLS</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/5 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Smartphone className="h-4 w-4 text-harvest" />
                <span>Android & iOS Expo App</span>
              </div>
              <p className="mt-1 text-xs text-forest-soft/75">
                Real-time sync with the web marketplace for farmers, buyers, and delivery partners.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-forest-soft/70 sm:flex-row">
          <p>© {new Date().getFullYear()} RythuMarket. Built for Telangana Agriculture.</p>
          <p>Legal policies are provided as review drafts prior to commercial launch.</p>
        </div>
      </div>
    </footer>
  );
}
