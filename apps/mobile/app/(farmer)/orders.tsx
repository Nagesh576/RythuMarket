import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { FarmerOrder } from '@rythumarket/types';
import { formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { subscribeToOrderUpdates } from '@rythumarket/database';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function FarmerOrdersScreen() {
  const { user } = useMobileApp();
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [farmerId, setFarmerId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!mobileSupabase || !user) return;
    const { data: fp } = await mobileSupabase
      .from('farmer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (!fp) return;
    setFarmerId(fp.id);
    const { data } = await mobileSupabase
      .from('farmer_orders')
      .select('*')
      .eq('farmer_id', fp.id)
      .order('created_at', { ascending: false });
    setOrders((data ?? []) as FarmerOrder[]);
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const client = mobileSupabase;
    if (!client || !farmerId) return;
    const ch = subscribeToOrderUpdates(client, farmerId, 'farmer', loadOrders);
    return () => {
      client.removeChannel(ch);
    };
  }, [farmerId, loadOrders]);

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.empty}>No incoming orders yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.num}>{item.suborder_number}</Text>
            <Text style={styles.status}>{item.status.replace(/_/g, ' ')}</Text>
            <Text style={styles.total}>{formatINR(item.farmer_net_amount)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  empty: { textAlign: 'center', marginTop: 40, color: '#6B7280' },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  num: { fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  status: { fontSize: 12, color: RYTHU_THEME.colors.primary, marginTop: 4, textTransform: 'capitalize' },
  total: { fontSize: 16, fontWeight: '700', marginTop: 6 },
});
