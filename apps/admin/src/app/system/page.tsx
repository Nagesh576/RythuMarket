'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Database, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

function SystemAdminContent() {
  const searchParams = useSearchParams();
  const { user, toast } = useAdmin();
  const [tab, setTab] = useState(searchParams.get('tab') ?? 'settings');
  const [flags, setFlags] = useState<{ id: string; key: string; name: string; scope: string; is_enabled: boolean }[]>([]);
  const [integrations, setIntegrations] = useState<{ id: string; name: string; status: string; last_synced_at: string | null }[]>([]);
  const [roles, setRoles] = useState<{ id: string; slug: string; name: string; description: string | null }[]>([]);
  const [audits, setAudits] = useState<
    { id: string; action: string; entity_type: string; reason: string | null; created_at: string }[]
  >([]);
  const [webMaintenance, setWebMaintenance] = useState(false);
  const [mobileMaintenance, setMobileMaintenance] = useState(false);
  const [maintenanceMsg, setMaintenanceMsg] = useState('');

  const loadSystem = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const [fRes, iRes, rRes, aRes, mRes] = await Promise.all([
      supabase.from('feature_flags').select('id, key, name, scope, is_enabled').order('name'),
      supabase.from('integration_status').select('id, name, status, last_synced_at').order('name'),
      supabase.from('admin_roles').select('id, slug, name, description').order('name'),
      supabase.from('audit_logs').select('id, action, entity_type, reason, created_at').order('created_at', { ascending: false }).limit(50),
      supabase.from('site_settings').select('published_value').eq('key', 'maintenance').maybeSingle(),
    ]);
    setFlags((fRes.data ?? []) as typeof flags);
    setIntegrations((iRes.data ?? []) as typeof integrations);
    setRoles((rRes.data ?? []) as typeof roles);
    setAudits((aRes.data ?? []) as typeof audits);
    if (mRes.data?.published_value) {
      const m = mRes.data.published_value as Record<string, unknown>;
      setWebMaintenance(Boolean(m.webMaintenance));
      setMobileMaintenance(Boolean(m.mobileMaintenance));
      setMaintenanceMsg(String(m.message ?? ''));
    }
  }, []);

  useEffect(() => {
    loadSystem();
  }, [loadSystem]);

  const toggleFlag = async (f: { id: string; name: string; is_enabled: boolean }) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase.from('feature_flags').update({ is_enabled: !f.is_enabled, updated_by: user.id }).eq('id', f.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'toggle_feature_flag',
      entityType: 'feature_flags',
      entityId: f.id,
      updatedValue: { is_enabled: !f.is_enabled },
    });
    toast(`Feature "${f.name}" ${!f.is_enabled ? 'enabled' : 'disabled'}.`);
    await loadSystem();
  };

  const saveMaintenance = async () => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    const val = {
      webMaintenance,
      mobileMaintenance,
      readOnlyMode: false,
      message: maintenanceMsg || 'Scheduled maintenance in progress.',
    };
    await supabase
      .from('site_settings')
      .update({ draft_value: val, published_value: val, status: 'published', updated_by: user.id })
      .eq('key', 'maintenance');
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'update_maintenance_mode',
      entityType: 'site_settings',
      updatedValue: val,
      reason: 'System maintenance toggle',
    });
    toast('Maintenance mode configuration published live!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          System Settings, RBAC &amp; Immutable Audit Logs
        </h1>
        <p className="text-xs text-gray-500">
          Centralized feature flags, maintenance switches, integration health, and append-only audit trails
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'settings', label: 'Maintenance & Flags' },
          { id: 'integrations', label: 'Integrations' },
          { id: 'rbac', label: 'Roles & Permissions (8)' },
          { id: 'audit', label: `Audit Logs (${audits.length})` },
          { id: 'health', label: 'Database & Backup' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              tab === t.id ? 'bg-forest text-white' : 'border border-forest/15 bg-white text-gray-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-red-200 bg-white p-6 shadow-sm space-y-4 dark:bg-[#102117]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-red-700">
              <ShieldAlert className="h-5 w-5" /> Maintenance Mode Controls
            </h2>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={webMaintenance}
                onChange={(e) => setWebMaintenance(e.target.checked)}
              />
              Enable Website Maintenance Mode (rythu-market-nine.vercel.app)
            </label>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={mobileMaintenance}
                onChange={(e) => setMobileMaintenance(e.target.checked)}
              />
              Enable Mobile App Maintenance Mode
            </label>
            <textarea
              rows={3}
              value={maintenanceMsg}
              onChange={(e) => setMaintenanceMsg(e.target.value)}
              placeholder="Public maintenance message..."
              className="w-full rounded-xl border border-forest/20 bg-cream p-3 text-xs"
            />
            <button
              type="button"
              onClick={saveMaintenance}
              className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
            >
              Publish Maintenance Settings
            </button>
          </div>

          <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm space-y-3 dark:bg-[#102117]">
            <h2 className="font-heading text-base font-bold">Feature Flags</h2>
            {flags.map((f) => (
              <div key={f.id} className="flex items-center justify-between rounded-xl border border-forest/10 p-3 text-xs">
                <div>
                  <p className="font-bold">{f.name}</p>
                  <p className="font-mono text-[10px] text-gray-500">
                    {f.key} • scope: {f.scope}
                  </p>
                </div>
                <input type="checkbox" checked={f.is_enabled} onChange={() => toggleFlag(f)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'integrations' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {integrations.map((i) => (
            <div key={i.id} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm dark:bg-[#102117]">
              <div className="flex items-center justify-between">
                <p className="font-heading text-sm font-bold">{i.name}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${i.status === 'healthy' ? 'bg-forest-soft text-forest-dark' : 'bg-amber-100 text-amber-800'}`}>
                  {i.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Credentials remain strictly in Supabase Edge Function secrets — never exposed to browser clients.
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'rbac' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((r) => (
            <div key={r.id} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm dark:bg-[#102117]">
              <div className="flex items-center gap-2 text-forest">
                <ShieldCheck className="h-4 w-4" />
                <span className="font-heading text-sm font-bold">{r.name}</span>
              </div>
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">{r.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
          <table className="w-full text-left text-xs">
            <thead className="bg-forest-soft/60 uppercase text-forest-dark">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {audits.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 text-gray-500">
                    {new Date(a.created_at).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-bold text-forest">{a.action}</td>
                  <td className="px-4 py-2.5">{a.entity_type}</td>
                  <td className="px-4 py-2.5 text-gray-600">{a.reason ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'health' && (
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm space-y-3 text-xs dark:bg-[#102117]">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold">
            <Database className="h-5 w-5 text-forest" /> Supabase PostgreSQL Health &amp; Recovery
          </h2>
          <p><strong>Project Ref:</strong> <code>abgmdmsxbyahbbwzawfo</code> (Region: Mumbai <code>ap-south-1</code>)</p>
          <p><strong>RLS Enforcement:</strong> Enabled on all 60+ RythuMarket application &amp; CMS tables.</p>
          <p><strong>Backup &amp; Recovery:</strong> Automated daily backups &amp; Point-in-Time Recovery (PITR on Pro plan) are managed via Supabase Dashboard → Database → Backups. Content revisions can be restored instantly from the Website Builder Revisions tab.</p>
        </div>
      )}
    </div>
  );
}

export default function SystemAdminPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading System Settings...</div>}>
      <SystemAdminContent />
    </Suspense>
  );
}
