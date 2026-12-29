'use client';

import { useCallback, useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

interface TicketRow {
  id: string;
  subject: string;
  category: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  user?: { full_name: string; email: string | null; phone: string | null } | null;
}

export default function SupportAdminPage() {
  const { user, toast } = useAdmin();
  const [tickets, setTickets] = useState<TicketRow[]>([]);

  const loadTickets = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const { data } = await supabase
      .from('support_tickets')
      .select('id, subject, category, description, status, priority, created_at, user:profiles!support_tickets_user_id_fkey(full_name, email, phone)')
      .order('created_at', { ascending: false })
      .limit(100);
    setTickets((data ?? []) as unknown as TicketRow[]);
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const updateStatus = async (ticket: TicketRow, status: string) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase
      .from('support_tickets')
      .update({ status, assigned_admin_id: user.id })
      .eq('id', ticket.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'update_support_ticket_status',
      entityType: 'support_tickets',
      entityId: ticket.id,
      previousValue: { status: ticket.status },
      updatedValue: { status },
    });
    toast(`Ticket marked as ${status}.`);
    await loadTickets();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          <LifeBuoy className="h-6 w-6 text-forest" /> Customer Support &amp; Grievances ({tickets.length})
        </h1>
        <p className="text-xs text-gray-500">
          All contact form submissions from RythuMarket web &amp; mobile (also forwarded to rythumarket07@gmail.com)
        </p>
      </div>

      <div className="space-y-3">
        {tickets.map((t) => (
          <div key={t.id} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm dark:bg-[#102117]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-forest-dark">
                    {t.category}
                  </span>
                  <h2 className="font-heading text-sm font-bold">{t.subject}</h2>
                </div>
                <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300">{t.description}</p>
                <p className="mt-2 text-[11px] text-gray-500">
                  From: <strong>{t.user?.full_name ?? 'User'}</strong> ({t.user?.email ?? '—'} • {t.user?.phone ?? '—'}) •{' '}
                  {new Date(t.created_at).toLocaleString('en-IN')}
                </p>
              </div>
              <select
                value={t.status}
                onChange={(e) => updateStatus(t, e.target.value)}
                className="rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-bold"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
