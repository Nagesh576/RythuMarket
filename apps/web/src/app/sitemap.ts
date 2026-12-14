import type { MetadataRoute } from 'next';
import { TELANGANA_DISTRICTS } from '@rythumarket/shared';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rythumarket.in';
  const staticRoutes = [
    '',
    '/marketplace',
    '/explore-telangana',
    '/farmers',
    '/market-prices',
    '/about',
    '/contact',
    '/legal/privacy-policy',
    '/legal/terms',
    '/legal/cancellation-policy',
    '/legal/refund-policy',
    '/legal/shipping-policy',
    '/legal/farmer-agreement',
  ];

  const districtRoutes = TELANGANA_DISTRICTS.map((d) => `/explore-telangana/${d.slug}`);

  return [...staticRoutes, ...districtRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route.startsWith('/explore-telangana') ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}
