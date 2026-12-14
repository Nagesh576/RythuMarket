'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  CartItem,
  NotificationItem,
  Product,
  Profile,
  SupportedLanguage,
  UserRole,
} from '@rythumarket/types';
import { getDictionary, type TranslationDictionary } from '@rythumarket/translations';
import { subscribeToNotifications } from '@rythumarket/database';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';

interface AppContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: TranslationDictionary;
  darkMode: boolean;
  toggleDarkMode: () => void;
  user: User | null;
  profile: Profile | null;
  roles: UserRole[];
  loadingAuth: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  cartItems: CartItem[];
  cartCount: number;
  addToCart: (product: Product, quantity?: number) => Promise<{ ok: boolean; error?: string }>;
  updateCartQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeCartItem: (cartItemId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  notifications: NotificationItem[];
  unreadNotifications: number;
  markNotificationRead: (id: string) => Promise<void>;
  selectedDistrictSlug: string | null;
  setSelectedDistrictSlug: (slug: string | null) => void;
  supabaseReady: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [selectedDistrictSlug, setSelectedDistrictSlug] = useState<string | null>(null);

  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  useEffect(() => {
    const savedLang = window.localStorage.getItem('rythu_lang');
    if (savedLang === 'en' || savedLang === 'te') {
      setLanguageState(savedLang);
    }
    const savedTheme = window.localStorage.getItem('rythu_theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      window.localStorage.setItem('rythu_theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const refreshCart = useCallback(async () => {
    if (!supabase || !user) {
      setCartItems([]);
      return;
    }
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('buyer_id', user.id)
      .maybeSingle();

    if (!cart) {
      setCartItems([]);
      return;
    }

    const { data: items } = await supabase
      .from('cart_items')
      .select(
        `
        *,
        product:products(
          *,
          images:product_images(*),
          district:districts(*),
          farmer:farmer_profiles(*, profile:profiles(id, full_name))
        )
      `
      )
      .eq('cart_id', cart.id)
      .order('created_at', { ascending: true });

    setCartItems((items ?? []) as CartItem[]);
  }, [supabase, user]);

  const refreshAuth = useCallback(async () => {
    if (!supabase) {
      setLoadingAuth(false);
      return;
    }
    setLoadingAuth(true);
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    setUser(authUser ?? null);

    if (authUser) {
      const [{ data: profileData }, { data: rolesData }, { data: notifData }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', authUser.id),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (profileData) {
        const typed = profileData as Profile;
        setProfile(typed);
        if (typed.preferred_language === 'en' || typed.preferred_language === 'te') {
          setLanguageState(typed.preferred_language);
          window.localStorage.setItem('rythu_lang', typed.preferred_language);
        }
      }
      setRoles(((rolesData ?? []) as { role: UserRole }[]).map((r) => r.role));
      setNotifications((notifData ?? []) as NotificationItem[]);
    } else {
      setProfile(null);
      setRoles([]);
      setNotifications([]);
      setCartItems([]);
    }
    setLoadingAuth(false);
  }, [supabase]);

  useEffect(() => {
    refreshAuth();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      refreshAuth();
    });
    return () => subscription.unsubscribe();
  }, [supabase, refreshAuth]);

  useEffect(() => {
    if (user) {
      refreshCart();
    }
  }, [user, refreshCart]);

  useEffect(() => {
    if (!supabase || !user) return;
    const channel = subscribeToNotifications(supabase, user.id, (payload) => {
      setNotifications((prev) => [payload as unknown as NotificationItem, ...prev]);
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, user]);

  const setLanguage = useCallback(
    async (lang: SupportedLanguage) => {
      setLanguageState(lang);
      window.localStorage.setItem('rythu_lang', lang);
      if (supabase && user) {
        await supabase.from('profiles').update({ preferred_language: lang }).eq('id', user.id);
      }
    },
    [supabase, user]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
    setCartItems([]);
    setNotifications([]);
  }, [supabase]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured yet.' };
      }
      if (!user) {
        return { ok: false, error: 'Please login to add products to your cart.' };
      }
      const qty = Math.max(quantity, product.min_order_quantity || 1);
      if (qty > product.available_quantity) {
        return { ok: false, error: `Only ${product.available_quantity} ${product.unit} available.` };
      }

      let { data: cart } = await supabase
        .from('carts')
        .select('id')
        .eq('buyer_id', user.id)
        .maybeSingle();

      if (!cart) {
        const { data: created, error: createErr } = await supabase
          .from('carts')
          .insert({ buyer_id: user.id })
          .select('id')
          .single();
        if (createErr || !created) return { ok: false, error: createErr?.message ?? 'Cart error' };
        cart = created;
      }

      const existing = cartItems.find((item) => item.product_id === product.id);
      if (existing) {
        const newQty = Math.min(product.available_quantity, existing.quantity + qty);
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: newQty })
          .eq('id', existing.id);
        if (error) return { ok: false, error: error.message };
      } else {
        const { error } = await supabase.from('cart_items').insert({
          cart_id: cart.id,
          product_id: product.id,
          quantity: qty,
        });
        if (error) return { ok: false, error: error.message };
      }

      await refreshCart();
      return { ok: true };
    },
    [supabase, user, cartItems, refreshCart]
  );

  const updateCartQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      if (!supabase) return;
      if (quantity <= 0) {
        await supabase.from('cart_items').delete().eq('id', cartItemId);
      } else {
        await supabase.from('cart_items').update({ quantity }).eq('id', cartItemId);
      }
      await refreshCart();
    },
    [supabase, refreshCart]
  );

  const removeCartItem = useCallback(
    async (cartItemId: string) => {
      if (!supabase) return;
      await supabase.from('cart_items').delete().eq('id', cartItemId);
      await refreshCart();
    },
    [supabase, refreshCart]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!supabase) return;
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    },
    [supabase]
  );

  const t = useMemo(() => getDictionary(language), [language]);
  const cartCount = useMemo(() => cartItems.length, [cartItems]);
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t,
        darkMode,
        toggleDarkMode,
        user,
        profile,
        roles,
        loadingAuth,
        refreshAuth,
        signOut,
        cartItems,
        cartCount,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        refreshCart,
        notifications,
        unreadNotifications,
        markNotificationRead,
        selectedDistrictSlug,
        setSelectedDistrictSlug,
        supabaseReady: isSupabaseConfigured,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProviders');
  return ctx;
}
