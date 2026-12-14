import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Profile, SupportedLanguage, UserRole } from '@rythumarket/types';
import { getDictionary, type TranslationDictionary } from '@rythumarket/translations';
import { mobileSupabase, isMobileSupabaseConfigured } from '@/lib/supabase';

interface MobileContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: TranslationDictionary;
  user: User | null;
  profile: Profile | null;
  roles: UserRole[];
  loading: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  supabaseReady: boolean;
}

const MobileContext = createContext<MobileContextValue | null>(null);

export function MobileAppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    if (!mobileSupabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await mobileSupabase.auth.getUser();
    const authUser = data.user ?? null;
    setUser(authUser);

    if (authUser) {
      const [{ data: p }, { data: r }] = await Promise.all([
        mobileSupabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
        mobileSupabase.from('user_roles').select('role').eq('user_id', authUser.id),
      ]);
      if (p) {
        const typed = p as Profile;
        setProfile(typed);
        if (typed.preferred_language === 'en' || typed.preferred_language === 'te') {
          setLanguageState(typed.preferred_language);
        }
      }
      setRoles(((r ?? []) as { role: UserRole }[]).map((x) => x.role));
    } else {
      setProfile(null);
      setRoles([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshAuth();
    if (!mobileSupabase) return;
    const {
      data: { subscription },
    } = mobileSupabase.auth.onAuthStateChange(() => {
      refreshAuth();
    });
    return () => subscription.unsubscribe();
  }, [refreshAuth]);

  const setLanguage = useCallback(
    async (lang: SupportedLanguage) => {
      setLanguageState(lang);
      if (mobileSupabase && user) {
        await mobileSupabase.from('profiles').update({ preferred_language: lang }).eq('id', user.id);
      }
    },
    [user]
  );

  const signOut = useCallback(async () => {
    if (!mobileSupabase) return;
    await mobileSupabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
  }, []);

  const t = useMemo(() => getDictionary(language), [language]);

  return (
    <MobileContext.Provider
      value={{
        language,
        setLanguage,
        t,
        user,
        profile,
        roles,
        loading,
        refreshAuth,
        signOut,
        supabaseReady: isMobileSupabaseConfigured,
      }}
    >
      {children}
    </MobileContext.Provider>
  );
}

export function useMobileApp() {
  const ctx = useContext(MobileContext);
  if (!ctx) throw new Error('useMobileApp must be used inside MobileAppProvider');
  return ctx;
}
