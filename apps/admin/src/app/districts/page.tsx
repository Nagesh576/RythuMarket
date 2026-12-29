'use client';

import { useCallback, useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { getAdminSupabase } from '@/lib/supabase/client';
import { logAdminAction } from '@/lib/audit';
import { useAdmin } from '@/components/providers/AdminProvider';

interface DistrictRow {
  id: string;
  code: string;
  name: string;
  name_te: string;
  headquarters: string | null;
  service_enabled: boolean;
  delivery_charge: number;
  announcement: string | null;
}

export default function DistrictsAdminPage() {
  const { user, toast } = useAdmin();
  const [districts, setDistricts] = useState<DistrictRow[]>([]);

  const loadDistricts = useCallback(async () => {
    const supabase = getAdminSupabase();
    if (!supabase) return;
    const { data } = await supabase
      .from('districts')
      .select('id, code, name, name_te, headquarters, service_enabled, delivery_charge, announcement')
      .order('name', { ascending: true });
    setDistricts((data ?? []) as DistrictRow[]);
  }, []);

  useEffect(() => {
    loadDistricts();
  }, [loadDistricts]);

  const toggleService = async (d: DistrictRow) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    const next = !d.service_enabled;
    await supabase.from('districts').update({ service_enabled: next }).eq('id', d.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'toggle_district_service',
      entityType: 'districts',
      entityId: d.id,
      previousValue: { service_enabled: d.service_enabled },
      updatedValue: { service_enabled: next },
    });
    toast(`${d.name} commercial delivery ${next ? 'enabled' : 'paused'} (district remains selectable).`);
    await loadDistricts();
  };

  const updateFee = async (d: DistrictRow, fee: number) => {
    const supabase = getAdminSupabase();
    if (!supabase || !user) return;
    await supabase.from('districts').update({ delivery_charge: fee }).eq('id', d.id);
    await logAdminAction(supabase, {
      actorId: user.id,
      action: 'update_district_delivery_fee',
      entityType: 'districts',
      entityId: d.id,
      updatedValue: { delivery_charge: fee },
    });
    toast(`Updated ${d.name} delivery fee to ₹${fee}.`);
    await loadDistricts();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-heading text-2xl font-extrabold text-forest-dark dark:text-white">
          <MapPin className="h-6 w-6 text-forest" /> Telangana 33 Districts Manager
        </h1>
        <p className="text-xs text-gray-500">
          All 33 Telangana districts remain selectable for location discovery while commercial service availability &amp; fees are independently controlled.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm dark:bg-[#102117]">
        <table className="w-full text-left text-xs">
          <thead className="bg-forest-soft/60 uppercase text-forest-dark">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">District (EN)</th>
              <th className="px-4 py-3">District (తెలుగు)</th>
              <th className="px-4 py-3">HQ</th>
              <th className="px-4 py-3">Delivery Fee (₹)</th>
              <th className="px-4 py-3">Commercial Service</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {districts.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-2.5 font-mono text-forest">{d.code}</td>
                <td className="px-4 py-2.5 font-bold">{d.name}</td>
                <td className="px-4 py-2.5">{d.name_te}</td>
                <td className="px-4 py-2.5 text-gray-500">{d.headquarters}</td>
                <td className="px-4 py-2.5">
                  <input
                    type="number"
                    defaultValue={d.delivery_charge ?? 30}
                    onBlur={(e) => updateFee(d, Number(e.target.value))}
                    className="w-20 rounded-lg border border-forest/20 bg-cream px-2 py-1 text-xs font-bold"
                  />
                </td>
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleService(d)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      d.service_enabled
                        ? 'bg-forest-soft text-forest-dark'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {d.service_enabled ? 'Active' : 'Paused'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
