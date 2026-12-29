'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { formatINR } from '@rythumarket/shared';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

interface OrderRow {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  payment_method: string;
  payment_status: string;
  delivery_method: string;
  created_at: string;
}

const VALID_STATUSES = [
  'order_placed',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'refund_requested',
  'refunded',
];

export default function OrdersAdminPage() {
  const { user, toast } = useAdmin();
  const [orders, setOrders] = useState<OrderRow[]>([]);

  const loadOrders = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const { data } = await supabase
      .from('orders')
      .select('id, order_number, total_amount, status, payment_method, payment_status, delivery_method, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    setOrders((data ?? []) as OrderRow[]);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrderStatus = async (order: OrderRow, nextStatus: string) => {
    const reason = window.prompt(`Reason for changing ${order.order_number} to "${nextStatus}":`);
    if (!reason?.trim()) {
      toast('A recorded reason is required for order status overrides.', 'info');
      return;
    }
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase.from('orders').update({ status: nextStatus }).eq('id', order.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'admin_order_status_change',
      entityType: 'orders',
      entityId: order.id,
      previousValue: { status: order.status },
      updatedValue: { status: nextStatus },
      reason: reason.trim(),
    });
    toast(`Updated ${order.order_number} to ${nextStatus}.`);
    await loadOrders();
  };

  const exportCsv = () => {
    const header = ['Order Number', 'Status', 'Payment Method', 'Payment Status', 'Total INR', 'Created At'];
    const rows = orders.map((o) => [
      o.order_number,
      o.status,
      o.payment_method,
      o.payment_status,
      String(o.total_amount),
      o.created_at,
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rythumarket-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
            Orders Administration ({orders.length})
          </h1>
          <p className="text-xs text-gray-500">
            Audited order lifecycle management with mandatory reason logging and CSV export
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
        <table className="w-full text-left text-xs">
          <thead className="bg-forest-soft/60 uppercase text-forest-dark">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Fulfillment</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono font-bold text-forest-dark">{o.order_number}</td>
                <td className="px-4 py-3 font-bold">{formatINR(o.total_amount)}</td>
                <td className="px-4 py-3 uppercase">
                  {o.payment_method} ({o.payment_status})
                </td>
                <td className="px-4 py-3 capitalize">{o.delivery_method.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3 text-gray-500">
                  {new Date(o.created_at).toLocaleDateString('en-IN')}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={o.status}
                    onChange={(e) => updateOrderStatus(o, e.target.value)}
                    className="rounded-lg border border-forest/20 bg-cream px-2 py-1 text-xs font-bold"
                  >
                    {VALID_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
