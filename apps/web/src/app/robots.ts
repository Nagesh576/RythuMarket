import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rythumarket.in';
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/farmer', '/buyer', '/delivery', '/checkout', '/messages'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
