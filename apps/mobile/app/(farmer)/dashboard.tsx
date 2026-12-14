import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function FarmerDashboardScreen() {
  const { user } = useMobileApp();
  const [counts, setCounts] = useState({ products: 0, orders: 0, earnings: 0 });

  useEffect(() => {
    async function load() {
      if (!mobileSupabase || !user) return;
      const { data: fp } = await mobileSupabase
        .from('farmer_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!fp) return;
      const [{ count: pCount }, { data: ord }] = await Promise.all([
        mobileSupabase.from('products').select('id', { count: 'exact', head: true }).eq('farmer_id', fp.id),
        mobileSupabase.from('farmer_orders').select('farmer_net_amount, status').eq('farmer_id', fp.id),
      ]);
      const earnings = (ord ?? [])
        .filter((o: { status: string }) => o.status !== 'cancelled' && o.status !== 'refunded')
        .reduce((sum: number, o: { farmer_net_amount: number }) => sum + Number(o.farmer_net_amount), 0);
      setCounts({ products: pCount ?? 0, orders: (ord ?? []).length, earnings });
    }
    load();
  }, [user]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Farmer Overview</Text>
      <View style={styles.grid}>
        <View style={styles.card}>
          <Text style={styles.label}>My Products</Text>
          <Text style={styles.val}>{counts.products}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Orders</Text>
          <Text style={styles.val}>{counts.orders}</Text>
        </View>
        <View style={[styles.card, { width: '100%' }]}>
          <Text style={styles.label}>Net Earnings</Text>
          <Text style={styles.val}>{formatINR(counts.earnings)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream, padding: 16 },
  title: { fontSize: 20, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexGrow: 1, minWidth: '45%', backgroundColor: '#FFF', padding: 18, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  label: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  val: { fontSize: 22, fontWeight: '800', color: RYTHU_THEME.colors.primary, marginTop: 6 },
});
