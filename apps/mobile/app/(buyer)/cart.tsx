import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { CartItem } from '@rythumarket/types';
import { formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerCartScreen() {
  const router = useRouter();
  const { user, t } = useMobileApp();
  const [items, setItems] = useState<CartItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    if (!mobileSupabase || !user) {
      setItems([]);
      return;
    }
    setRefreshing(true);
    const { data: cart } = await mobileSupabase
      .from('carts')
      .select('id')
      .eq('buyer_id', user.id)
      .maybeSingle();

    if (!cart) {
      setItems([]);
      setRefreshing(false);
      return;
    }

    const { data } = await mobileSupabase
      .from('cart_items')
      .select('*, product:products(*, district:districts(name))')
      .eq('cart_id', cart.id)
      .order('created_at', { ascending: true });

    setItems((data ?? []) as CartItem[]);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const updateQty = async (item: CartItem, delta: number) => {
    if (!mobileSupabase) return;
    const next = Number(item.quantity) + delta;
    if (next <= 0) {
      await mobileSupabase.from('cart_items').delete().eq('id', item.id);
    } else {
      await mobileSupabase.from('cart_items').update({ quantity: next }).eq('id', item.id);
    }
    await loadCart();
  };

  const subtotal = items.reduce(
    (sum, i) => sum + Number(i.product?.price ?? 0) * Number(i.quantity),
    0
  );

  const handleCheckoutPickupCod = async () => {
    if (!mobileSupabase || !user || items.length === 0) return;
    setPlacing(true);
    setMessage(null);
    const { data, error } = await mobileSupabase.rpc('create_checkout_order', {
      p_delivery_method: 'customer_pickup',
      p_delivery_address_id: null,
      p_payment_method: 'cod',
      p_coupon_code: null,
      p_notes: 'Ordered via RythuMarket Mobile App',
    });
    setPlacing(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    const order = data as { order_number?: string; total_amount?: number };
    setMessage(`Order ${order.order_number ?? ''} placed! Total: ${formatINR(order.total_amount ?? subtotal)}`);
    await loadCart();
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>{t.nav.cart}</Text>
        <Text style={styles.sub}>Sign in to add Telangana produce to your cart and place orders.</Text>
        <Pressable onPress={() => router.push('/(auth)/login')} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>{t.nav.login}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadCart} />}
        ListHeaderComponent={message ? <Text style={styles.msg}>{message}</Text> : undefined}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.title}>{t.nav.cart}</Text>
            <Text style={styles.sub}>{t.emptyStates.emptyCart}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.product?.name ?? 'Product'}</Text>
              <Text style={styles.price}>
                {formatINR(item.product?.price ?? 0)} / {item.product?.unit ?? 'kg'}
              </Text>
            </View>
            <View style={styles.qtyRow}>
              <Pressable onPress={() => updateQty(item, -1)} style={styles.qtyBtn}>
                <Text style={styles.qtyText}>−</Text>
              </Pressable>
              <Text style={styles.qtyVal}>{item.quantity}</Text>
              <Pressable onPress={() => updateQty(item, 1)} style={styles.qtyBtn}>
                <Text style={styles.qtyText}>+</Text>
              </Pressable>
            </View>
          </View>
        )}
      />

      {items.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalVal}>{formatINR(subtotal)}</Text>
          </View>
          <Pressable
            onPress={handleCheckoutPickupCod}
            disabled={placing}
            style={styles.checkoutBtn}
          >
            <Text style={styles.primaryText}>
              {placing ? 'Placing Order...' : 'Place Pickup Order (COD)'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  title: { fontSize: 20, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  sub: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  msg: { backgroundColor: '#DCFCE7', color: '#14532D', padding: 12, borderRadius: 12, fontSize: 13, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  name: { fontSize: 15, fontWeight: '700', color: '#1F2937' },
  price: { fontSize: 13, color: RYTHU_THEME.colors.primary, marginTop: 3, fontWeight: '600' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: { backgroundColor: RYTHU_THEME.colors.primarySoft, width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 18, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  qtyVal: { fontSize: 14, fontWeight: '700', minWidth: 20, textAlign: 'center', color: '#1F2937' },
  footer: { backgroundColor: '#FFF', padding: 16, borderTopWidth: 1, borderTopColor: '#E5E7EB', gap: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 15, fontWeight: '600', color: '#4B5563' },
  totalVal: { fontSize: 18, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  checkoutBtn: { backgroundColor: RYTHU_THEME.colors.primary, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  primaryBtn: { backgroundColor: RYTHU_THEME.colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  primaryText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
