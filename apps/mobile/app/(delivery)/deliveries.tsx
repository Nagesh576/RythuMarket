import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import type { Delivery } from '@rythumarket/types';
import { RYTHU_THEME } from '@rythumarket/shared';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function DeliveryListMobileScreen() {
  const { user } = useMobileApp();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!mobileSupabase || !user) return;
      const { data: dp } = await mobileSupabase
        .from('delivery_partner_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!dp) return;
      const { data } = await mobileSupabase
        .from('deliveries')
        .select('*')
        .eq('delivery_partner_id', dp.id)
        .order('created_at', { ascending: false });
      setDeliveries((data ?? []) as Delivery[]);
    }
    load();
  }, [user]);

  const shareLocationOnce = async (delivery: Delivery) => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setGpsStatus('Location permission denied. Live tracking not started.');
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    if (mobileSupabase && delivery.delivery_partner_id) {
      await mobileSupabase.from('deliveries').update({ tracking_active: true }).eq('id', delivery.id);
      await mobileSupabase.from('delivery_tracking').insert({
        delivery_id: delivery.id,
        delivery_partner_id: delivery.delivery_partner_id,
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy_meters: loc.coords.accuracy ?? null,
      });
      setGpsStatus(`Live GPS ping recorded (${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)})`);
    }
  };

  return (
    <View style={styles.container}>
      {gpsStatus && <Text style={styles.gps}>{gpsStatus}</Text>}
      <FlatList
        data={deliveries}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.empty}>No assigned deliveries yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.addr}>Pickup: {item.pickup_address}</Text>
            <Text style={styles.addr}>Drop: {item.dropoff_address}</Text>
            <Pressable onPress={() => shareLocationOnce(item)} style={styles.btn}>
              <Text style={styles.btnText}>Share Live GPS Ping</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  gps: { backgroundColor: RYTHU_THEME.colors.primarySoft, padding: 10, fontSize: 12, color: RYTHU_THEME.colors.primaryDark, textAlign: 'center' },
  empty: { textAlign: 'center', marginTop: 40, color: '#6B7280' },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 12, gap: 6, borderWidth: 1, borderColor: '#E5E7EB' },
  addr: { fontSize: 13, color: RYTHU_THEME.colors.text },
  btn: { marginTop: 8, backgroundColor: RYTHU_THEME.colors.primary, padding: 12, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
