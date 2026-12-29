'use client';

import { useCallback, useEffect, useState } from 'react';
import { Megaphone, ShieldAlert, X } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

interface AnnouncementBanner {
  id: string;
  title: string;
  message: string;
  severity: string;
}

export function LiveCmsBridge() {
  const [announcement, setAnnouncement] = useState<AnnouncementBanner | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [maintenance, setMaintenance] = useState<{ active: boolean; message: string }>({
    active: false,
    message: '',
  });

  const loadPublishedCms = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const [{ data: theme }, { data: maint }, { data: anns }] = await Promise.all([
      supabase
        .from('site_themes')
        .select('published_tokens')
        .eq('is_active', true)
        .eq('status', 'published')
        .maybeSingle(),
      supabase
        .from('site_settings')
        .select('published_value')
        .eq('key', 'maintenance')
        .eq('status', 'published')
        .maybeSingle(),
      supabase
        .from('announcements')
        .select('id, title, message, severity')
        .eq('is_active', true)
        .in('channel', ['all', 'web'])
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

    if (theme?.published_tokens) {
      const t = theme.published_tokens as Record<string, string>;
      const root = document.documentElement;
      if (t.primary) root.style.setProperty('--forest-primary', t.primary);
      if (t.dark) root.style.setProperty('--forest-dark', t.dark);
      if (t.cream) root.style.setProperty('--bg-cream', t.cream);
      if (t.accent) root.style.setProperty('--harvest-yellow', t.accent);
    }

    if (maint?.published_value) {
      const m = maint.published_value as Record<string, unknown>;
      setMaintenance({
        active: Boolean(m.webMaintenance),
        message: String(
          m.message ?? 'RythuMarket is undergoing scheduled maintenance. Please check back shortly.'
        ),
      });
    }

    if (anns && anns[0]) {
      setAnnouncement(anns[0] as AnnouncementBanner);
    } else {
      setAnnouncement(null);
    }
  }, []);

  useEffect(() => {
    loadPublishedCms();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const ch = supabase
      .channel('rythu-live-cms')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_themes' }, loadPublishedCms)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, loadPublishedCms)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, loadPublishedCms)
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadPublishedCms]);

  return (
    <>
      {maintenance.active && (
        <div className="bg-red-700 px-4 py-2.5 text-center text-xs font-bold text-white">
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            {maintenance.message}
          </span>
        </div>
      )}

      {announcement && !dismissed && (
        <div className="bg-forest-dark px-4 py-2 text-xs text-forest-soft">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-harvest" />
              <span className="font-bold text-white">{announcement.title}:</span>
              <span>{announcement.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss announcement"
              className="rounded p-1 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
