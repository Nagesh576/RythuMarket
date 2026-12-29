'use client';

import { useCallback, useEffect, useState } from 'react';
import { Truck } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { useAdmin } from '@/components/providers/AdminProvider';

interface DeliveryZoneRow {
  id: string;
  is_serviceable: boolean;
  base_delivery_fee: number;
  partner_delivery_fee: number;
  free_delivery_threshold: number;
  cod_enabled: boolean;
  pickup_enabled: boolean;
  district?: { name: string } | null;
}

export default function DeliveryAdminPage() {
  const { toast } = useAdmin();
  const [zones, setZones] = useState<DeliveryZoneRow[]>([]);

  const loadZones = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const { data } = await supabase
      .from('delivery_zones')
      .select('id, is_serviceable, base_delivery_fee, partner_delivery_fee, free_delivery_threshold, cod_enabled, pickup_enabled, district:districts(name)')
      .order('created_at', { ascending: true });
    setZones((data ?? []) as unknown as DeliveryZoneRow[]);
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const toggleZoneField = async (
    zone: DeliveryZoneRow,
    field: 'is_serviceable' | 'cod_enabled' | 'pickup_enabled'
  ) => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    await supabase.from('delivery_zones').update({ [field]: !zone[field] }).eq('id', zone.id);
    toast(`Updated delivery rule for ${zone.district?.name ?? 'district'}.`);
    await loadZones();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          <Truck className="h-6 w-6 text-forest" /> Telangana Delivery Zones ({zones.length})
        </h1>
        <p className="text-xs text-gray-500">
          Configure district-wise serviceability, COD availability, and farm pickup rules
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
        <table className="w-full text-left text-xs">
          <thead className="bg-forest-soft/60 uppercase text-forest-dark">
            <tr>
              <th className="px-4 py-3">District</th>
              <th className="px-4 py-3">Base Fee</th>
              <th className="px-4 py-3">Partner Fee</th>
              <th className="px-4 py-3">Serviceable</th>
              <th className="px-4 py-3">COD</th>
              <th className="px-4 py-3">Farm Pickup</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {zones.map((z) => (
              <tr key={z.id}>
                <td className="px-4 py-2.5 font-bold">{z.district?.name ?? 'Telangana'}</td>
                <td className="px-4 py-2.5">₹{z.base_delivery_fee}</td>
                <td className="px-4 py-2.5">₹{z.partner_delivery_fee}</td>
                <td className="px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={z.is_serviceable}
                    onChange={() => toggleZoneField(z, 'is_serviceable')}
                  />
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={z.cod_enabled}
                    onChange={() => toggleZoneField(z, 'cod_enabled')}
                  />
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={z.pickup_enabled}
                    onChange={() => toggleZoneField(z, 'pickup_enabled')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
