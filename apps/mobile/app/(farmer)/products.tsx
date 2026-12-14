import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { Product } from '@rythumarket/types';
import { formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function FarmerProductsScreen() {
  const { user } = useMobileApp();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    async function load() {
      if (!mobileSupabase || !user) return;
      const { data: fp } = await mobileSupabase
        .from('farmer_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!fp) return;
      const { data } = await mobileSupabase
        .from('products')
        .select('*')
        .eq('farmer_id', fp.id)
        .order('created_at', { ascending: false });
      setProducts((data ?? []) as Product[]);
    }
    load();
  }, [user]);

  return (
    <View style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.empty}>No products listed yet. Tap Add Product to publish.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>
              {formatINR(item.price)} / {item.unit} • Stock: {item.available_quantity}
            </Text>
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
  name: { fontSize: 15, fontWeight: '700', color: RYTHU_THEME.colors.text },
  meta: { marginTop: 4, fontSize: 12, color: RYTHU_THEME.colors.primary },
});
