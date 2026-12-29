'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Command,
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sprout,
  Sun,
  X,
} from 'lucide-react';
import { ADMIN_NAV_GROUPS } from '@/config/navigation';
import { useAdmin } from '@/components/providers/AdminProvider';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { fullName, roleName, darkMode, toggleDarkMode, signOut } = useAdmin();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  const liveWebUrl =
    process.env.NEXT_PUBLIC_LIVE_WEB_URL || 'https://rythu-market-nine.vercel.app';

  // Command Palette hotkey (Ctrl+K / Cmd+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allNavItems = useMemo(
    () =>
      ADMIN_NAV_GROUPS.flatMap((g) =>
        g.items.map((item) => ({ ...item, group: g.title }))
      ),
    []
  );

  const filteredCmd = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 12);
    return allNavItems.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        (i.keywords ?? '').toLowerCase().includes(q)
    );
  }, [cmdQuery, allNavItems]);

  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-cream dark:bg-[#09130d]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden flex-col border-r border-forest/15 bg-forest-dark text-white transition-all duration-200 lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-emerald/20 text-forest-emerald">
              <Sprout className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <p className="font-heading text-sm font-bold leading-tight text-white">
                  RythuMarket
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold">
                  Super Admin
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-forest-soft/70 hover:bg-white/10 hover:text-white"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-forest-soft/55">
                  {group.title}
                </p>
              )}
              <div className="mt-1.5 space-y-0.5">
                {group.items.map((item) => {
                  const baseHref = item.href.split('?')[0];
                  const active = pathname === baseHref && !item.href.includes('?');
                  return (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      title={item.label}
                      className={`block truncate rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                        active
                          ? 'bg-forest-emerald text-white shadow'
                          : 'text-forest-soft/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {collapsed ? item.label.slice(0, 2).toUpperCase() : item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <a
            href={liveWebUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-forest-soft hover:bg-white/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {!collapsed && <span>Open Live Website</span>}
          </a>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-forest/10 bg-white/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#0e1b13]/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-charcoal lg:hidden dark:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              <span className="font-semibold text-forest dark:text-forest-emerald">RythuMarket</span>
              <span className="mx-1.5">/</span>
              <span className="capitalize font-medium text-charcoal dark:text-white">
                {pathname === '/' ? 'Dashboard' : pathname.slice(1).replace(/-/g, ' ')}
              </span>
            </div>
          </div>

          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden w-72 items-center justify-between rounded-xl border border-forest/15 bg-cream px-3 py-2 text-xs text-gray-500 transition hover:border-forest sm:flex dark:border-white/10 dark:bg-[#09130d] dark:text-gray-300"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" /> Search modules, pages...
            </span>
            <span className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-gray-600 shadow-sm dark:bg-white/10 dark:text-gray-300">
              <Command className="h-2.5 w-2.5" />K
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-full p-2 text-gray-600 hover:bg-forest-soft/60 dark:text-gray-300 dark:hover:bg-white/10"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/support"
              className="rounded-full p-2 text-gray-600 hover:bg-forest-soft/60 dark:text-gray-300 dark:hover:bg-white/10"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <div className="hidden items-center gap-2 rounded-full border border-forest/15 bg-forest-soft/40 px-3 py-1.5 sm:flex dark:border-white/10 dark:bg-white/5">
              <ShieldCheck className="h-4 w-4 text-forest dark:text-forest-emerald" />
              <div className="leading-tight">
                <p className="text-xs font-bold text-charcoal dark:text-white">{fullName}</p>
                <p className="text-[10px] font-semibold text-forest dark:text-forest-emerald">
                  {roleName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="rounded-full p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-300"
              title="Secure Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-forest-dark text-white">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <span className="font-heading font-bold">RythuMarket Super Admin</span>
              <button type="button" onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {ADMIN_NAV_GROUPS.map((g) => (
                <div key={g.title}>
                  <p className="px-2 text-[10px] font-bold uppercase text-forest-soft/55">
                    {g.title}
                  </p>
                  <div className="mt-1 space-y-0.5">
                    {g.items.map((item) => (
                      <Link
                        key={item.href + item.label}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-lg px-2.5 py-2 text-xs text-forest-soft/90 hover:bg-white/10"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Command Palette Modal */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-forest/20 bg-white shadow-2xl dark:bg-[#102117]">
            <div className="flex items-center border-b border-forest/10 px-4 py-3">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to any admin module..."
                className="ml-3 flex-1 bg-transparent text-sm outline-none"
              />
              <button type="button" onClick={() => setCmdOpen(false)}>
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filteredCmd.map((item) => (
                <button
                  key={item.href + item.label}
                  type="button"
                  onClick={() => {
                    router.push(item.href);
                    setCmdOpen(false);
                    setCmdQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs hover:bg-forest-soft/60 dark:hover:bg-white/10"
                >
                  <span className="font-semibold">{item.label}</span>
                  <span className="text-[10px] font-bold uppercase text-gray-400">
                    {item.group}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
