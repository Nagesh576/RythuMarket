'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getAdminSupabase } from '@/lib/supabase/client';

export interface ToastItem {
  id: string;
  title: string;
  tone: 'success' | 'error' | 'info';
}

interface AdminContextValue {
  user: User | null;
  fullName: string;
  roleSlug: string;
  roleName: string;
  isSuperAdmin: boolean;
  loading: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  toast: (title: string, tone?: 'success' | 'error' | 'info') => void;
  refreshAdmin: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState('Administrator');
  const [roleSlug, setRoleSlug] = useState('admin');
  const [roleName, setRoleName] = useState('Administrator');
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const supabase = useMemo(() => getAdminSupabase(), []);

  useEffect(() => {
    const saved = window.localStorage.getItem('rythu_admin_theme');
    if (saved === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      window.localStorage.setItem('rythu_admin_theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const toast = useCallback((title: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const refreshAdmin = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    setUser(authUser ?? null);

    if (authUser) {
      const [{ data: prof }, { data: adminRoleRow }] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', authUser.id).maybeSingle(),
        supabase
          .from('admin_user_roles')
          .select('role:admin_roles(slug, name)')
          .eq('user_id', authUser.id)
          .eq('is_active', true)
          .limit(1)
          .maybeSingle(),
      ]);

      if (prof?.full_name) setFullName(prof.full_name);
      const rawRole = adminRoleRow?.role as unknown;
      const roleObj = Array.isArray(rawRole)
        ? (rawRole[0] as { slug?: string; name?: string } | undefined)
        : (rawRole as { slug?: string; name?: string } | null);
      if (roleObj?.slug) {
        setRoleSlug(roleObj.slug);
        setRoleName(roleObj.name ?? 'Administrator');
      }
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    refreshAdmin();
  }, [refreshAdmin]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    if (user) {
      await supabase.from('admin_login_events').insert({
        user_id: user.id,
        email: user.email,
        event_type: 'logout',
      });
    }
    await supabase.auth.signOut();
    window.location.href = '/login';
  }, [supabase, user]);

  return (
    <AdminContext.Provider
      value={{
        user,
        fullName,
        roleSlug,
        roleName,
        isSuperAdmin: roleSlug === 'super_admin',
        loading,
        darkMode,
        toggleDarkMode,
        toast,
        refreshAdmin,
        signOut,
      }}
    >
      {children}
      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-xl ${
              t.tone === 'error'
                ? 'bg-red-600'
                : t.tone === 'info'
                ? 'bg-charcoal'
                : 'bg-forest'
            }`}
          >
            {t.title}
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
