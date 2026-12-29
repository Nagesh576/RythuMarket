import type { Metadata } from 'next';
import './globals.css';
import { AdminProvider } from '@/components/providers/AdminProvider';
import { AdminShell } from '@/components/layout/AdminShell';

export const metadata: Metadata = {
  title: {
    default: 'RythuMarket Super Admin Portal',
    template: '%s | RythuMarket Super Admin',
  },
  description:
    'Centralized enterprise administration, visual website CMS, theme management, and operations platform for RythuMarket Telangana.',
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Telugu:wght@400;500;600;700&family=Poppins:wght@600;700;800&display=swap"
        />
      </head>
      <body className="font-sans antialiased">
        <AdminProvider>
          <AdminShell>{children}</AdminShell>
        </AdminProvider>
      </body>
    </html>
  );
}
