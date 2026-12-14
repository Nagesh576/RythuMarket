'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, ShieldCheck, Truck } from 'lucide-react';
import type { Delivery, DeliveryPartnerProfile, DeliveryStatus } from '@rythumarket/types';
import { formatINR } from '@rythumarket/shared';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/components/providers/AppProviders';

export default function DeliveryDashboardPage() {
  const { user } = useApp();
  const [partner, setPartner] = useState<DeliveryPartnerProfile | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [trackingDeliveryId, setTrackingDeliveryId] = useState<string | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const loadDeliveries = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const { data: dp } = await supabase
      .from('delivery_partner_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!dp) return;
    const typed = dp as DeliveryPartnerProfile;
    setPartner(typed);

    const { data: rows } = await supabase
      .from('deliveries')
      .select('*')
      .eq('delivery_partner_id', typed.id)
      .order('created_at', { ascending: false });
    setDeliveries((rows ?? []) as Delivery[]);
  }, [user]);

  useEffect(() => {
    loadDeliveries();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [loadDeliveries]);

  const updateDeliveryStatus = async (deliveryId: string, status: DeliveryStatus) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase
      .from('deliveries')
      .update({
        status,
        picked_up_at: status === 'picked_up' ? new Date().toISOString() : undefined,
        delivered_at: status === 'delivered' ? new Date().toISOString() : undefined,
        tracking_active: status === 'delivered' ? false : undefined,
      })
      .eq('id', deliveryId);
    await loadDeliveries();
  };

  // Live GPS tracking ONLY when partner explicitly grants permission (never simulated)
  const startLiveGpsTracking = async (deliveryId: string) => {
    if (!navigator.geolocation || !partner) {
      setGpsNotice('Device geolocation is unavailable.');
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setGpsNotice('Requesting device GPS permission...');
    await supabase
      .from('delivery_partner_profiles')
      .update({ gps_tracking_consent: true })
      .eq('id', partner.id);
    await supabase.from('deliveries').update({ tracking_active: true }).eq('id', deliveryId);

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        setTrackingDeliveryId(deliveryId);
        setGpsNotice(
          `Live GPS active (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
        await supabase.from('delivery_tracking').insert({
          delivery_id: deliveryId,
          delivery_partner_id: partner.id,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy_meters: pos.coords.accuracy,
        });
      },
      (err) => {
        setGpsNotice(`GPS permission denied or unavailable: ${err.message}`);
        setTrackingDeliveryId(null);
      },
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
  };

  const stopLiveGpsTracking = async (deliveryId: string) => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.from('deliveries').update({ tracking_active: false }).eq('id', deliveryId);
    }
    setTrackingDeliveryId(null);
    setGpsNotice('Live GPS tracking stopped.');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-forest-dark dark:text-white">
            Delivery Partner Dashboard
          </h1>
          <p className="mt-1 text-sm text-ink/65">
            Manage assigned farm pickups, buyer drop-offs, navigation, and verified earnings
          </p>
        </div>
        <div className="flex gap-3">
          <div className="rounded-2xl border border-forest/15 bg-white px-4 py-2.5 text-center shadow-sm dark:bg-[#102117]">
            <p className="text-[11px] text-ink/60">Completed</p>
            <p className="font-heading text-lg font-bold text-forest">
              {partner?.completed_deliveries ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-forest/15 bg-white px-4 py-2.5 text-center shadow-sm dark:bg-[#102117]">
            <p className="text-[11px] text-ink/60">Total Earnings</p>
            <p className="font-heading text-lg font-bold text-forest">
              {formatINR(partner?.total_earnings ?? 0)}
            </p>
          </div>
        </div>
      </div>

      {gpsNotice && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-forest/20 bg-forest-soft/50 px-4 py-3 text-xs font-semibold text-forest-dark">
          <ShieldCheck className="h-4 w-4 text-forest" /> {gpsNotice}
        </div>
      )}

      <div className="mt-8 space-y-4">
        {deliveries.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-forest/25 bg-white p-12 text-center dark:bg-[#102117]">
            <Truck className="mx-auto h-10 w-10 text-forest" />
            <h2 className="mt-3 font-heading text-lg font-bold">No Assigned Deliveries Yet</h2>
            <p className="mt-1 text-sm text-ink/65">
              Assigned Telangana farm pickups and deliveries will appear here in real time.
            </p>
          </div>
        ) : (
          deliveries.map((d) => {
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
              d.pickup_address
            )}&destination=${encodeURIComponent(d.dropoff_address)}`;
            const isTrackingThis = trackingDeliveryId === d.id;

            return (
              <div
                key={d.id}
                className="rounded-2xl border border-forest/15 bg-white p-5 shadow-card dark:bg-[#102117]"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 text-sm">
                    <p className="flex items-center gap-1.5 font-semibold text-forest-dark">
                      <MapPin className="h-4 w-4 text-forest" /> Pickup: {d.pickup_address}
                    </p>
                    <p className="flex items-center gap-1.5 text-ink/75">
                      <Navigation className="h-4 w-4 text-harvest" /> Drop-off: {d.dropoff_address}
                    </p>
                    <p className="text-xs font-semibold text-forest">
                      Partner Payout: {formatINR(d.partner_earnings)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border border-forest/25 px-3.5 py-2 text-xs font-semibold text-forest-dark hover:bg-forest-soft"
                    >
                      Open Google Maps
                    </a>
                    {isTrackingThis ? (
                      <button
                        type="button"
                        onClick={() => stopLiveGpsTracking(d.id)}
                        className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Stop Live GPS
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startLiveGpsTracking(d.id)}
                        className="rounded-xl bg-forest px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Share Live GPS
                      </button>
                    )}
                    <select
                      value={d.status}
                      onChange={(e) =>
                        updateDeliveryStatus(d.id, e.target.value as DeliveryStatus)
                      }
                      className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-semibold"
                    >
                      <option value="assigned">Assigned</option>
                      <option value="accepted">Accepted</option>
                      <option value="picked_up">Picked Up</option>
                      <option value="in_transit">In Transit</option>
                      <option value="delivered">Delivered</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
