'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  History,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Upload,
} from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

interface SiteSectionRow {
  id: string;
  page_slug: string;
  section_key: string;
  display_order: number;
  is_enabled: boolean;
  status: string;
  draft_config: Record<string, unknown>;
  published_config: Record<string, unknown>;
}

interface ThemeTokens {
  primary: string;
  secondary: string;
  dark: string;
  cream: string;
  accent: string;
  text: string;
  radius: string;
  headingFont: string;
  bodyFont: string;
  animationIntensity: string;
}

interface RevisionRow {
  id: string;
  entity_type: string;
  entity_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  change_summary: string | null;
  created_at: string;
}

function WebsiteBuilderContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') ?? 'sections';
  const { user, toast } = useAdmin();

  const [tab, setTab] = useState(initialTab);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [sections, setSections] = useState<SiteSectionRow[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [themeId, setThemeId] = useState<string>('');
  const [tokens, setTokens] = useState<ThemeTokens>({
    primary: '#166534',
    secondary: '#10B981',
    dark: '#14532D',
    cream: '#FFFDF5',
    accent: '#F59E0B',
    text: '#111827',
    radius: '16px',
    headingFont: 'Poppins',
    bodyFont: 'Inter',
    animationIntensity: 'normal',
  });
  const [revisions, setRevisions] = useState<RevisionRow[]>([]);
  const [mediaAssets, setMediaAssets] = useState<
    { id: string; file_name: string; public_url: string; created_at: string }[]
  >([]);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [{ data: sec }, { data: th }, { data: rev }, { data: med }] = await Promise.all([
      supabase
        .from('site_sections')
        .select('*')
        .eq('page_slug', 'home')
        .order('display_order', { ascending: true }),
      supabase.from('site_themes').select('*').eq('is_active', true).maybeSingle(),
      supabase
        .from('content_revisions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('media_assets')
        .select('id, file_name, public_url, created_at')
        .order('created_at', { ascending: false })
        .limit(24),
    ]);

    const secList = (sec ?? []) as SiteSectionRow[];
    setSections(secList);
    if (!selectedId && secList[0]) setSelectedId(secList[0].id);
    if (th) {
      setThemeId(th.id);
      setTokens((prev) => ({ ...prev, ...(th.tokens as Partial<ThemeTokens>) }));
    }
    setRevisions((rev ?? []) as RevisionRow[]);
    setMediaAssets((med ?? []) as typeof mediaAssets);
  }, [selectedId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeSection = sections.find((s) => s.id === selectedId) ?? sections[0];

  const updateLocalDraft = (field: string, value: unknown) => {
    if (!activeSection) return;
    setSections((prev) =>
      prev.map((s) =>
        s.id === activeSection.id
          ? { ...s, draft_config: { ...s.draft_config, [field]: value } }
          : s
      )
    );
  };

  const toggleSectionEnabled = async (sec: SiteSectionRow) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    const nextEnabled = !sec.is_enabled;
    await supabase.from('site_sections').update({ is_enabled: nextEnabled }).eq('id', sec.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'toggle_homepage_section',
      entityType: 'site_sections',
      entityId: sec.id,
      previousValue: { is_enabled: sec.is_enabled },
      updatedValue: { is_enabled: nextEnabled },
    });
    toast(`Section "${sec.section_key}" ${nextEnabled ? 'enabled' : 'disabled'}.`);
    await loadAll();
  };

  const moveSection = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const a = sections[index];
    const b = sections[targetIdx];
    await Promise.all([
      supabase.from('site_sections').update({ display_order: b.display_order }).eq('id', a.id),
      supabase.from('site_sections').update({ display_order: a.display_order }).eq('id', b.id),
    ]);
    toast('Homepage section order updated.');
    await loadAll();
  };

  const saveSection = async (publish: boolean) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user || !activeSection) return;
    setSaving(true);
    const updatePayload = publish
      ? {
          draft_config: activeSection.draft_config,
          published_config: activeSection.draft_config,
          status: 'published',
          updated_by: user.id,
        }
      : {
          draft_config: activeSection.draft_config,
          status: 'draft',
          updated_by: user.id,
        };

    await supabase.from('site_sections').update(updatePayload).eq('id', activeSection.id);

    if (publish) {
      await supabase.from('content_revisions').insert({
        entity_type: 'site_sections',
        entity_id: activeSection.id,
        version_number: revisions.filter((r) => r.entity_id === activeSection.id).length + 1,
        snapshot: activeSection.draft_config,
        change_summary: `Published ${activeSection.section_key} section`,
        created_by: user.id,
      });
    }

    await logAdminAction(supabase, {
      actorId: user.id,
      action: publish ? 'publish_cms_section' : 'save_cms_draft',
      entityType: 'site_sections',
      entityId: activeSection.id,
      previousValue: activeSection.published_config,
      updatedValue: activeSection.draft_config,
    });

    setSaving(false);
    toast(
      publish
        ? `Published "${activeSection.section_key}" live to RythuMarket website!`
        : `Saved draft for "${activeSection.section_key}".`
    );
    await loadAll();
  };

  const saveTheme = async (publish: boolean) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user || !themeId) return;
    setSaving(true);
    const payload = publish
      ? { tokens, published_tokens: tokens, status: 'published', updated_by: user.id }
      : { tokens, status: 'draft', updated_by: user.id };
    await supabase.from('site_themes').update(payload).eq('id', themeId);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: publish ? 'publish_site_theme' : 'save_theme_draft',
      entityType: 'site_themes',
      entityId: themeId,
      updatedValue: tokens as unknown as Record<string, unknown>,
    });
    setSaving(false);
    toast(publish ? 'Published live theme tokens to website!' : 'Saved theme draft.');
    await loadAll();
  };

  const restoreRevision = async (rev: RevisionRow) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    if (rev.entity_type === 'site_sections') {
      await supabase
        .from('site_sections')
        .update({
          draft_config: rev.snapshot,
          published_config: rev.snapshot,
          status: 'published',
          updated_by: user.id,
        })
        .eq('id', rev.entity_id);
      await logAdminAction(supabase, {
        actorId: user.id,
        action: 'restore_cms_revision',
        entityType: rev.entity_type,
        entityId: rev.entity_id,
        updatedValue: rev.snapshot,
        reason: `Restored version #${rev.version_number}`,
      });
      toast(`Restored revision #${rev.version_number} live!`);
      await loadAll();
    }
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const supabase = getAdminSupabase();
    if (!file || !supabase || !user) return;
    const path = `cms/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('banners').upload(path, file);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    const { data: pub } = supabase.storage.from('banners').getPublicUrl(path);
    await supabase.from('media_assets').insert({
      bucket_id: 'banners',
      storage_path: path,
      public_url: pub.publicUrl,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      uploaded_by: user.id,
    });
    toast('Uploaded asset to Media Library!');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
            Visual Website Builder &amp; CMS
          </h1>
          <p className="text-xs text-gray-500">
            Edit homepage sections, Telugu/English copy, theme tokens, and media — publish live with zero redeployment
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'sections', label: 'Homepage Sections (12)' },
            { id: 'theme', label: 'Theme & Branding' },
            { id: 'media', label: 'Banners & Media' },
            { id: 'revisions', label: 'Revisions' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-forest text-white shadow'
                  : 'border border-forest/15 bg-white text-gray-600 dark:bg-[#102117] dark:text-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: HOMEPAGE 12-SECTION MANAGER + LIVE PREVIEW */}
      {tab === 'sections' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Ordered Sections List */}
          <div className="rounded-3xl border border-forest/10 bg-white p-4 shadow-sm lg:col-span-4 dark:border-white/10 dark:bg-[#102117]">
            <p className="px-2 text-xs font-bold uppercase text-gray-400">
              Homepage Sections ({sections.length})
            </p>
            <div className="mt-3 space-y-1.5">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition ${
                    activeSection?.id === sec.id
                      ? 'border-forest bg-forest-soft/60 font-bold text-forest-dark'
                      : 'border-forest/10 hover:bg-forest-soft/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(sec.id)}
                    className="flex-1 text-left capitalize"
                  >
                    {idx + 1}. {sec.section_key.replace(/_/g, ' ')}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      className="rounded p-1 hover:bg-white"
                      title="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      className="rounded p-1 hover:bg-white"
                      title="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <input
                      type="checkbox"
                      checked={sec.is_enabled}
                      onChange={() => toggleSectionEnabled(sec)}
                      title="Enable / Disable section"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Visual Editor + Device Preview */}
          <div className="space-y-5 lg:col-span-8">
            {activeSection && (
              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 pb-4">
                  <div>
                    <h2 className="font-heading text-lg font-bold capitalize">
                      Edit: {activeSection.section_key.replace(/_/g, ' ')}
                    </h2>
                    <p className="text-[11px] text-gray-500">
                      Status: <strong className="uppercase text-forest">{activeSection.status}</strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveSection(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 px-4 py-2 text-xs font-bold text-forest-dark hover:bg-forest-soft"
                    >
                      <Save className="h-3.5 w-3.5" /> Save Draft
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveSection(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white shadow hover:bg-forest-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Publish Live
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold">Title (English)</label>
                    <input
                      value={String(activeSection.draft_config.title ?? '')}
                      onChange={(e) => updateLocalDraft('title', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm dark:bg-[#09130d]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold">Title (తెలుగు)</label>
                    <input
                      value={String(activeSection.draft_config.title_te ?? '')}
                      onChange={(e) => updateLocalDraft('title_te', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm dark:bg-[#09130d]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold">Subtitle / Description</label>
                    <textarea
                      rows={3}
                      value={String(activeSection.draft_config.subtitle ?? '')}
                      onChange={(e) => updateLocalDraft('subtitle', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm dark:bg-[#09130d]"
                    />
                  </div>
                  {activeSection.section_key === 'hero' && (
                    <>
                      <div>
                        <label className="text-xs font-bold">Primary Button Text</label>
                        <input
                          value={String(activeSection.draft_config.primaryCta ?? '')}
                          onChange={(e) => updateLocalDraft('primaryCta', e.target.value)}
                          className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm dark:bg-[#09130d]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold">Hero Image URL</label>
                        <input
                          value={String(activeSection.draft_config.heroImage ?? '')}
                          onChange={(e) => updateLocalDraft('heroImage', e.target.value)}
                          className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm dark:bg-[#09130d]"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Multi-Device Live Preview Box */}
            <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102117]">
              <div className="flex items-center justify-between border-b border-forest/10 pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-forest">
                  <Eye className="h-4 w-4" /> Live Component Preview
                </span>
                <div className="flex gap-1.5">
                  {[
                    { id: 'desktop' as const, icon: Monitor },
                    { id: 'tablet' as const, icon: Tablet },
                    { id: 'mobile' as const, icon: Smartphone },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setPreviewDevice(d.id)}
                      className={`rounded-lg p-1.5 ${
                        previewDevice === d.id
                          ? 'bg-forest text-white'
                          : 'bg-forest-soft/50 text-forest-dark'
                      }`}
                    >
                      <d.icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex justify-center bg-gray-100/80 p-4 rounded-2xl dark:bg-black/30">
                <div
                  style={{
                    width:
                      previewDevice === 'mobile'
                        ? 340
                        : previewDevice === 'tablet'
                        ? 580
                        : '100%',
                    backgroundColor: tokens.primary,
                    borderRadius: tokens.radius,
                  }}
                  className="p-6 text-white shadow-lg transition-all"
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                    {activeSection?.section_key ?? 'hero'} • Preview ({previewDevice})
                  </p>
                  <h3 className="mt-2 font-heading text-xl font-extrabold">
                    {String(activeSection?.draft_config.title ?? 'RythuMarket')}
                  </h3>
                  {Boolean(activeSection?.draft_config.title_te) && (
                    <p className="mt-1 text-sm text-green-100">
                      {String(activeSection?.draft_config.title_te)}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-green-50/90">
                    {String(activeSection?.draft_config.subtitle ?? '')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: THEME & BRANDING */}
      {tab === 'theme' && (
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
              <Palette className="h-5 w-5 text-forest" /> Visual Theme &amp; Design Tokens
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => saveTheme(false)}
                className="rounded-xl border border-forest/20 px-4 py-2 text-xs font-bold text-forest-dark"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => saveTheme(true)}
                className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
              >
                Publish Theme Live
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ['primary', 'Primary Forest Green'],
                ['secondary', 'Secondary Emerald'],
                ['dark', 'Dark Green'],
                ['cream', 'Cream Background'],
                ['accent', 'Harvest Gold Accent'],
                ['text', 'Primary Text'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-2xl border border-forest/15 p-3.5">
                <div>
                  <p className="text-xs font-bold">{label}</p>
                  <p className="font-mono text-[11px] text-gray-500">{tokens[key]}</p>
                </div>
                <input
                  type="color"
                  value={tokens[key]}
                  onChange={(e) => setTokens((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded-lg border-0"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MEDIA LIBRARY */}
      {tab === 'media' && (
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold">Centralized Media Library</h2>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white">
              <Upload className="h-4 w-4" /> Upload Banner / Asset
              <input type="file" accept="image/*" onChange={handleMediaUpload} className="hidden" />
            </label>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {mediaAssets.map((m) => (
              <div key={m.id} className="overflow-hidden rounded-2xl border border-forest/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.public_url} alt={m.file_name} className="h-32 w-full object-cover" />
                <div className="p-2.5 text-xs">
                  <p className="truncate font-semibold">{m.file_name}</p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(m.public_url);
                      toast('Copied image URL!');
                    }}
                    className="mt-1 text-[11px] font-bold text-forest underline"
                  >
                    Copy Public URL
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: REVISIONS */}
      {tab === 'revisions' && (
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
            <History className="h-5 w-5 text-forest" /> Content Revision History
          </h2>
          <div className="mt-4 space-y-2.5">
            {revisions.length === 0 ? (
              <p className="text-xs text-gray-500">Publish any CMS section to start tracking revisions.</p>
            ) : (
              revisions.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-forest/15 p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold">
                      v{r.version_number} • {r.change_summary ?? r.entity_type}
                    </p>
                    <p className="text-gray-500">{new Date(r.created_at).toLocaleString('en-IN')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => restoreRevision(r)}
                    className="inline-flex items-center gap-1 rounded-lg bg-forest-soft px-3 py-1.5 font-bold text-forest-dark hover:bg-forest hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restore Live
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function WebsiteBuilderPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading Website Builder...</div>}>
      <WebsiteBuilderContent />
    </Suspense>
  );
}
