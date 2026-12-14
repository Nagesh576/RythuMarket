import Link from 'next/link';
import { ShieldCheck, Sprout, Truck, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-soft px-3.5 py-1 text-xs font-bold text-forest-dark">
        <Sprout className="h-3.5 w-3.5" /> Empowering Farmers. Connecting Buyers. Eliminating Middlemen.
      </span>
      <h1 className="mt-4 font-heading text-3xl font-extrabold text-forest-dark sm:text-4xl dark:text-white">
        About RythuMarket
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink/75 dark:text-gray-300">
        RythuMarket is a direct agricultural marketplace purpose-built for Telangana&apos;s farming communities across all 33 districts. Our mission is to help farmers earn fair, transparent prices by selling directly to households, retailers, hotels, restaurants, supermarkets, and wholesale buyers without unnecessary intermediaries.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Users,
            title: 'Direct Farmer Empowerment',
            body: 'Farmers control their own catalog, pricing, bulk discounts, and fulfillment options in Telugu or English.',
          },
          {
            icon: ShieldCheck,
            title: 'Transparent & Secure',
            body: 'Row Level Security, verified farmer badges, private document vaults, and server-verified Razorpay payments.',
          },
          {
            icon: Truck,
            title: 'Unified Web & Mobile',
            body: 'One Supabase backend synchronizes inventory, orders, chat, and notifications across Web, Android, and iOS in real time.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-forest/15 bg-white p-6 shadow-card dark:bg-[#102117]"
          >
            <item.icon className="h-7 w-7 text-forest" />
            <h2 className="mt-4 font-heading text-lg font-bold text-ink dark:text-white">
              {item.title}
            </h2>
            <p className="mt-2 text-sm text-ink/70 dark:text-gray-300">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/marketplace"
          className="rounded-full bg-forest px-6 py-3 text-sm font-bold text-white hover:bg-forest-dark"
        >
          Explore Marketplace
        </Link>
        <Link
          href="/register?role=farmer"
          className="rounded-full border border-forest/25 px-6 py-3 text-sm font-bold text-forest-dark hover:bg-forest-soft"
        >
          Start Selling as a Farmer
        </Link>
      </div>
    </div>
  );
}
