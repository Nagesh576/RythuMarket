import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { Order } from '@rythumarket/types';
import { formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { subscribeToOrderUpdates } from '@rythumarket/database';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerOrdersScreen() {
  const { user, t } = useMobileApp();
  const [orders, setOrders] = useState<Order[]>([]);

  const loadOrders = useCallback(async () => {
    if (!mobileSupabase || !user) return;
    const { data } = await mobileSupabase
      .from('orders')
      .select('*')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false });
    setOrders((data ?? []) as Order[]);
  }, [user]);

  useEffect(() => {
    loadOrders();
    const client = mobileSupabase;
    if (!client || !user) return;
    const ch = subscribeToOrderUpdates(client, user.id, 'buyer', loadOrders);
    return () => {
      client.removeChannel(ch);
    };
  }, [user, loadOrders]);

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.empty}>{t.emptyStates.noOrders}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.num}>{item.order_number}</Text>
            <Text style={styles.status}>{item.status.replace(/_/g, ' ')}</Text>
            <Text style={styles.total}>{formatINR(item.total_amount)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  empty: { textAlign: 'center', marginTop: 40, color: '#6B7280' },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  num: { fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  status: { marginTop: 4, fontSize: 12, color: RYTHU_THEME.colors.primary, textTransform: 'capitalize' },
  total: { marginTop: 8, fontSize: 16, fontWeight: '700' },
});
