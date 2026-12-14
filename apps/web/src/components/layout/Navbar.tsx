'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Bell,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShoppingCart,
  Sun,
  User,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { RythuLogo } from '@/components/brand/RythuLogo';
import { useApp } from '@/components/providers/AppProviders';

export function Navbar() {
  const pathname = usePathname();
  const {
    language,
    setLanguage,
    t,
    darkMode,
    toggleDarkMode,
    user,
    roles,
    cartCount,
    unreadNotifications,
    signOut,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/marketplace', label: t.nav.marketplace },
    { href: '/explore-telangana', label: t.nav.exploreDistricts },
    { href: '/farmers', label: t.nav.farmers },
    { href: '/market-prices', label: t.nav.marketPrices },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ];

  const primaryDashboardHref = roles.includes('admin')
    ? '/admin'
    : roles.includes('farmer')
    ? '/farmer/dashboard'
    : roles.includes('delivery_partner')
    ? '/delivery/dashboard'
    : '/buyer/dashboard';

  return (
    <header className="sticky top-0 z-50 border-b border-forest/10 glass-panel">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="RythuMarket Home">
          <RythuLogo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-forest-soft text-forest-dark dark:bg-forest/30 dark:text-forest-soft'
                    : 'text-ink/80 hover:bg-forest-soft/50 hover:text-forest-dark dark:text-gray-200 dark:hover:bg-forest/20'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Language Switcher EN / తెలుగు */}
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-white/80 px-3 py-1.5 text-xs font-semibold text-forest-dark transition hover:bg-forest-soft dark:border-forest-light/30 dark:bg-forest-dark/40 dark:text-forest-soft"
            title="Switch Language (English / Telugu)"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{language === 'en' ? 'తెలుగు' : 'English'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="rounded-full p-2 text-ink/70 hover:bg-forest-soft/60 dark:text-gray-200 dark:hover:bg-forest/30"
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative inline-flex items-center justify-center rounded-full p-2 text-forest-dark hover:bg-forest-soft dark:text-forest-soft"
            aria-label={t.nav.cart}
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-harvest text-[11px] font-bold text-white shadow"
              >
                {cartCount}
              </motion.span>
            )}
          </Link>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href={primaryDashboardHref}
                className="relative inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white shadow-soft transition hover:bg-forest-dark"
              >
                <User className="h-3.5 w-3.5" />
                <span>{roles.includes('admin') ? t.nav.admin : t.nav.dashboard}</span>
                {unreadNotifications > 0 && (
                  <span className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-harvest text-[10px]">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="rounded-full p-2 text-ink/60 hover:bg-red-50 hover:text-red-600 dark:text-gray-300"
                aria-label={t.nav.logout}
                title={t.nav.logout}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-forest-dark hover:bg-forest-soft/60 dark:text-forest-soft"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-forest-dark"
              >
                {t.nav.register}
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-ink lg:hidden dark:text-white"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-forest/10 bg-cream px-4 py-4 lg:hidden dark:bg-[#0b1610]"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-forest-soft dark:text-gray-100"
                >
                  {link.label}
                </Link>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-forest/10 pt-3">
                {user ? (
                  <>
                    <Link
                      href={primaryDashboardHref}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      <Bell className="h-4 w-4" />
                      {t.nav.dashboard}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setMobileOpen(false);
                      }}
                      className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600"
                    >
                      {t.nav.logout}
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-forest/20 px-4 py-2.5 text-center text-sm font-semibold text-forest-dark"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-forest px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      {t.nav.register}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
