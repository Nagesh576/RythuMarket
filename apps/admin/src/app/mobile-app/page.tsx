'use client';

import { useCallback, useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

interface AppVersionRow {
  id: string;
  platform: 'android' | 'ios';
  latest_version: string;
  min_supported_version: string;
  force_update: boolean;
  update_message: string | null;
  download_url: string | null;
}

export default function MobileAppAdminPage() {
  const { user, toast } = useAdmin();
  const [configId, setConfigId] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerTitleTe, setBannerTitleTe] = useState('');
  const [supportEmail, setSupportEmail] = useState('rythumarket07@gmail.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [versions, setVersions] = useState<AppVersionRow[]>([]);

  const loadMobileConfig = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [{ data: cfg }, { data: ver }] = await Promise.all([
      supabase.from('app_config').select('*').eq('key', 'mobile_home').maybeSingle(),
      supabase.from('app_versions').select('*').order('platform'),
    ]);
    if (cfg) {
      setConfigId(cfg.id);
      const val = (cfg.published_value ?? {}) as Record<string, unknown>;
      setBannerTitle(String(val.bannerTitle ?? ''));
      setBannerTitleTe(String(val.bannerTitleTe ?? ''));
      setSupportEmail(String(val.supportEmail ?? 'rythumarket07@gmail.com'));
      setMaintenanceMode(Boolean(val.maintenanceMode));
    }
    setVersions((ver ?? []) as AppVersionRow[]);
  }, []);

  useEffect(() => {
    loadMobileConfig();
  }, [loadMobileConfig]);

  const publishMobileConfig = async () => {
    const supabase = getAdminSupabase();
    if (!supabase || !user || !configId) return;
    const payload = {
      showBanner: true,
      bannerTitle,
      bannerTitleTe,
      supportEmail,
      maintenanceMode,
    };
    await supabase
      .from('app_config')
      .update({ draft_value: payload, published_value: payload, status: 'published', updated_by: user.id })
      .eq('id', configId);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'publish_mobile_remote_config',
      entityType: 'app_config',
      entityId: configId,
      updatedValue: payload,
    });
    toast('Published mobile remote configuration live!');
  };

  const updateVersion = async (v: AppVersionRow) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase
      .from('app_versions')
      .update({
        latest_version: v.latest_version,
        min_supported_version: v.min_supported_version,
        force_update: v.force_update,
        download_url: v.download_url,
        updated_by: user.id,
      })
      .eq('id', v.id);
    toast(`Saved ${v.platform.toUpperCase()} version configuration.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          <Smartphone className="h-6 w-6 text-forest" /> Mobile App Remote Configuration
        </h1>
        <p className="text-xs text-gray-500">
          Remotely update banners, maintenance mode, Telugu/English copy, and Android/iOS minimum supported versions
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm space-y-4 dark:bg-[#102117]">
          <h2 className="font-heading text-base font-bold">Live Mobile Home Remote Config</h2>
          <div>
            <label className="text-xs font-bold">Mobile Banner Title (English)</label>
            <input
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold">Mobile Banner Title (తెలుగు)</label>
            <input
              value={bannerTitleTe}
              onChange={(e) => setBannerTitleTe(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold">Support Contact Email</label>
            <input
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-red-700">
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
            />
            Enable Mobile App Maintenance Mode
          </label>
          <button
            type="button"
            onClick={publishMobileConfig}
            className="rounded-xl bg-forest px-5 py-2.5 text-xs font-bold text-white"
          >
            Publish to Mobile App
          </button>
        </div>

        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm space-y-4 dark:bg-[#102117]">
          <h2 className="font-heading text-base font-bold">App Version Management (Android &amp; iOS)</h2>
          {versions.map((v, idx) => (
            <div key={v.id} className="rounded-2xl border border-forest/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-sm font-bold uppercase text-forest">{v.platform}</span>
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={v.force_update}
                    onChange={(e) =>
                      setVersions((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, force_update: e.target.checked } : x))
                      )
                    }
                  />
                  Force Update
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={v.latest_version}
                  onChange={(e) =>
                    setVersions((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, latest_version: e.target.value } : x))
                    )
                  }
                  placeholder="Latest Version"
                  className="rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs"
                />
                <input
                  value={v.min_supported_version}
                  onChange={(e) =>
                    setVersions((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, min_supported_version: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Min Supported"
                  className="rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs"
                />
              </div>
              <input
                value={v.download_url ?? ''}
                onChange={(e) =>
                  setVersions((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, download_url: e.target.value } : x))
                  )
                }
                placeholder="APK / Store Download URL"
                className="w-full rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => updateVersion(v)}
                className="rounded-xl bg-forest-soft px-3.5 py-1.5 text-xs font-bold text-forest-dark hover:bg-forest hover:text-white"
              >
                Save {v.platform.toUpperCase()} Version
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
