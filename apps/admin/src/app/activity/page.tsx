'use client';

import { useEffect, useState } from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';

export default function ActivityFeedPage() {
  const [logins, setLogins] = useState<
    { id: string; email: string | null; event_type: string; created_at: string }[]
  >([]);
  const [audits, setAudits] = useState<
    { id: string; action: string; entity_type: string; reason: string | null; created_at: string }[]
  >([]);

  useEffect(() => {
    async function load() {
      const supabase = getAdminSupabase();
      if (!supabase) return;
      const [{ data: l }, { data: a }] = await Promise.all([
        supabase
          .from('admin_login_events')
          .select('id, email, event_type, created_at')
          .order('created_at', { ascending: false })
          .limit(25),
        supabase
          .from('audit_logs')
          .select('id, action, entity_type, reason, created_at')
          .order('created_at', { ascending: false })
          .limit(25),
      ]);
      setLogins((l ?? []) as typeof logins);
      setAudits((a ?? []) as typeof audits);
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          Live Activity Feed
        </h1>
        <p className="text-xs text-gray-500">
          Real-time stream of administrator sign-ins and audited governance actions
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold">
            <Activity className="h-4 w-4 text-forest" /> Recent Admin Actions
          </h2>
          <div className="mt-4 space-y-2.5">
            {audits.length === 0 ? (
              <p className="text-xs text-gray-500">No audited actions recorded yet.</p>
            ) : (
              audits.map((a) => (
                <div key={a.id} className="rounded-xl border border-forest/10 p-3 text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="text-forest">{a.action}</span>
                    <span className="text-gray-400">
                      {new Date(a.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-gray-600 dark:text-gray-300">
                    Resource: <code>{a.entity_type}</code>
                    {a.reason ? ` • Reason: ${a.reason}` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#102117]">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold">
            <ShieldCheck className="h-4 w-4 text-forest-emerald" /> Admin Login History
          </h2>
          <div className="mt-4 space-y-2.5">
            {logins.length === 0 ? (
              <p className="text-xs text-gray-500">No login events recorded yet.</p>
            ) : (
              logins.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-xl border border-forest/10 p-3 text-xs">
                  <div>
                    <p className="font-bold">{l.email ?? 'Unknown'}</p>
                    <p className="capitalize text-forest">{l.event_type.replace(/_/g, ' ')}</p>
                  </div>
                  <span className="text-gray-400">
                    {new Date(l.created_at).toLocaleString('en-IN')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
