import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { Product } from '@rythumarket/types';
import { formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { subscribeToProductChanges } from '@rythumarket/database';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerHomeScreen() {
  const { t } = useMobileApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = useCallback(async () => {
    if (!mobileSupabase) return;
    setRefreshing(true);
    const { data } = await mobileSupabase
      .from('products')
      .select('*, district:districts(name, name_te), farmer:farmer_profiles(farm_name)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(25);
    setProducts((data ?? []) as Product[]);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadProducts();
    const client = mobileSupabase;
    if (!client) return;
    const ch = subscribeToProductChanges(client, loadProducts);
    return () => {
      client.removeChannel(ch);
    };
  }, [loadProducts]);

  return (
    <View style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadProducts} />
        }
        ListHeaderComponent={
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>{t.hero.headline}</Text>
            <Text style={styles.heroSub}>{t.brand.tagline}</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Live Telangana Produce Feed</Text>
            <Text style={styles.emptySub}>
              Products uploaded by farmers on the mobile app or website appear here in real time.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>
              {item.farmer?.farm_name ?? 'Telangana Farmer'} • {item.district?.name ?? 'Telangana'}
            </Text>
            <View style={styles.row}>
              <Text style={styles.price}>
                {formatINR(item.price)} / {item.unit}
              </Text>
              <Text style={styles.stock}>
                {item.available_quantity} {item.unit} left
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  hero: { backgroundColor: RYTHU_THEME.colors.primaryDark, padding: 20, margin: 16, borderRadius: 20 },
  heroTitle: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  heroSub: { color: '#DCFCE7', fontSize: 12, marginTop: 6 },
  card: { backgroundColor: '#FFF', marginHorizontal: 16, marginBottom: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  name: { fontSize: 16, fontWeight: '700', color: RYTHU_THEME.colors.text },
  meta: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  price: { fontSize: 16, fontWeight: '800', color: RYTHU_THEME.colors.primary },
  stock: { fontSize: 12, fontWeight: '600', color: '#16A34A' },
  empty: { padding: 32, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: RYTHU_THEME.colors.primaryDark },
  emptySub: { fontSize: 13, color: '#6B7280', textAlign: 'center', marginTop: 6 },
});
