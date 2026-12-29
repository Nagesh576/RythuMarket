import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { LiveCmsBridge } from '@/components/cms/LiveCmsBridge';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: {
    default: 'RythuMarket — Fresh From Telangana Farmers, Straight to Your Home',
    template: '%s | RythuMarket',
  },
  description:
    'Empowering Farmers. Connecting Buyers. Eliminating Middlemen. Buy fresh vegetables, fruits, rice, millets, and spices directly from verified farmers across all 33 districts of Telangana.',
  keywords: [
    'RythuMarket',
    'Telangana farmers marketplace',
    'direct farm to home',
    'Telangana agriculture',
    'fresh vegetables Telangana',
    'mandi prices Telangana',
  ],
  openGraph: {
    title: 'RythuMarket — Telangana Direct Agricultural Marketplace',
    description:
      'Buy fresh agricultural produce directly from farmers across all 33 districts of Telangana.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'RythuMarket',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Telugu:wght@400;500;600;700&family=Poppins:wght@500;600;700;800&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <AppProviders>
          <LiveCmsBridge />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
