import { notFound } from 'next/navigation';

const LEGAL_DOCS: Record<string, { title: string; sections: { heading: string; body: string }[] }> = {
  'privacy-policy': {
    title: 'Privacy Policy (Draft)',
    sections: [
      {
        heading: '1. Data We Collect',
        body: 'We collect account details, delivery addresses, Telangana district/mandal/village preferences, order records, and optional farmer verification documents stored in private Supabase Storage buckets.',
      },
      {
        heading: '2. Protection of Verification Documents',
        body: 'Farmer identity and land/organic verification documents are never exposed publicly. Access is restricted to the submitting farmer and authorized administrators via short-lived signed URLs.',
      },
      {
        heading: '3. Account Deletion & Consent',
        body: 'Users may request account deletion and control GPS location sharing permissions at any time from their account settings.',
      },
    ],
  },
  terms: {
    title: 'Terms and Conditions (Draft)',
    sections: [
      {
        heading: '1. Marketplace Role',
        body: 'RythuMarket connects registered Telangana farmers directly with buyers. Farmers independently set their product prices, available quantities, and fulfillment options.',
      },
      {
        heading: '2. Authentic Listings',
        body: 'Organic certification claims must be supported by valid verification documentation. Misleading listings may be suspended by platform administrators.',
      },
    ],
  },
  'cancellation-policy': {
    title: 'Cancellation Policy (Draft)',
    sections: [
      {
        heading: '1. Order Cancellation Window',
        body: 'Buyers may request cancellation before a farmer suborder transitions to Preparing or Out for Delivery. Perishable agricultural produce cannot be cancelled once dispatched.',
      },
    ],
  },
  'refund-policy': {
    title: 'Refund Policy (Draft)',
    sections: [
      {
        heading: '1. Eligible Refunds',
        body: 'Verified quality issues, undelivered items, or cancelled prepaid Razorpay orders are refunded to the original payment method upon administrative review.',
      },
    ],
  },
  'shipping-policy': {
    title: 'Shipping & Pickup Policy (Draft)',
    sections: [
      {
        heading: '1. Fulfillment Modes',
        body: 'Orders support Farmer Self-Delivery, Customer Farm/Collection Pickup, and Registered Delivery Partners across Telangana districts.',
      },
    ],
  },
  'farmer-agreement': {
    title: 'Farmer Seller Agreement (Draft)',
    sections: [
      {
        heading: '1. Direct Selling & Settlements',
        body: 'Farmers retain full control over selling prices. Platform commission rates are transparently displayed on every suborder, and settlements are processed via approved marketplace settlement rails.',
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(LEGAL_DOCS).map((slug) => ({ slug }));
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  if (!doc) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-amber-200 bg-harvest-soft/40 px-4 py-3 text-xs font-medium text-amber-900">
        Draft Legal Notice: This document is a template draft requiring business and legal counsel review prior to production launch.
      </div>
      <h1 className="mt-6 font-heading text-3xl font-bold text-forest-dark dark:text-white">
        {doc.title}
      </h1>
      <div className="mt-8 space-y-6">
        {doc.sections.map((s) => (
          <section key={s.heading} className="rounded-2xl border border-forest/10 bg-white p-6 dark:bg-[#102117]">
            <h2 className="font-heading text-lg font-bold text-ink dark:text-white">{s.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/75 dark:text-gray-300">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
