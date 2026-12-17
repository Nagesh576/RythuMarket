import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Product } from '@rythumarket/types';
import { DEFAULT_CATEGORIES, formatINR, RYTHU_THEME } from '@rythumarket/shared';
import { subscribeToProductChanges } from '@rythumarket/database';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80';

export default function BuyerHomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ district?: string }>();
  const { user, language, t } = useMobileApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [districtSlug, setDistrictSlug] = useState(params.district ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (params.district !== undefined) {
      setDistrictSlug(params.district);
    }
  }, [params.district]);

  const loadProducts = useCallback(async () => {
    if (!mobileSupabase) {
      setErrorMsg('Supabase is not configured in apps/mobile/.env.');
      return;
    }
    setRefreshing(true);
    setErrorMsg(null);
    const { data, error } = await mobileSupabase
      .from('products')
      .select(
        `*, images:product_images(*), category:categories(*), district:districts(*), farmer:farmer_profiles(*)`
      )
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      setErrorMsg(error.message);
    } else {
      setProducts((data ?? []) as Product[]);
    }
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

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categorySlug && p.category?.slug !== categorySlug) return false;
      if (districtSlug && p.district?.slug !== districtSlug) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !(p.name_te ?? '').includes(q) &&
        !(p.district?.name ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, categorySlug, districtSlug]);

  const handleAddToCart = async (product: Product) => {
    setFeedback(null);
    if (!mobileSupabase) return;
    if (!user) {
      router.push('/(auth)/login');
      return;
    }

    let { data: cart } = await mobileSupabase
      .from('carts')
      .select('id')
      .eq('buyer_id', user.id)
      .maybeSingle();

    if (!cart) {
      const { data: created, error: cartErr } = await mobileSupabase
        .from('carts')
        .insert({ buyer_id: user.id })
        .select('id')
        .single();
      if (cartErr || !created) {
        setFeedback(cartErr?.message ?? 'Could not create cart.');
        return;
      }
      cart = created;
    }

    const { data: existing } = await mobileSupabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cart.id)
      .eq('product_id', product.id)
      .maybeSingle();

    if (existing) {
      await mobileSupabase
        .from('cart_items')
        .update({ quantity: Math.min(product.available_quantity, Number(existing.quantity) + 1) })
        .eq('id', existing.id);
    } else {
      await mobileSupabase.from('cart_items').insert({
        cart_id: cart.id,
        product_id: product.id,
        quantity: Math.max(1, product.min_order_quantity || 1),
      });
    }

    setFeedback(`Added "${product.name}" to your cart!`);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadProducts} />}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.hero}>
              <Text style={styles.heroTitle}>{t.hero.headline}</Text>
              <Text style={styles.heroSub}>{t.brand.tagline}</Text>
            </View>

            <TextInput
              placeholder={t.actions.searchProducts}
              placeholderTextColor="#6B7280"
              value={search}
              onChangeText={setSearch}
              style={styles.search}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              <Pressable
                onPress={() => setCategorySlug('')}
                style={[styles.chip, !categorySlug && styles.chipActive]}
              >
                <Text style={[styles.chipText, !categorySlug && styles.chipTextActive]}>
                  All Categories
                </Text>
              </Pressable>
              {DEFAULT_CATEGORIES.map((cat) => {
                const active = categorySlug === cat.slug;
                return (
                  <Pressable
                    key={cat.slug}
                    onPress={() => setCategorySlug(active ? '' : cat.slug)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {language === 'te' ? cat.name_te : cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {districtSlug ? (
              <Pressable onPress={() => setDistrictSlug('')} style={styles.filterBanner}>
                <Text style={styles.filterBannerText}>
                  District filter: {districtSlug} (Tap to clear)
                </Text>
              </Pressable>
            ) : null}

            {feedback && <Text style={styles.feedback}>{feedback}</Text>}
            {errorMsg && <Text style={styles.errorBanner}>{errorMsg}</Text>}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No Produce Listed Yet</Text>
            <Text style={styles.emptySub}>
              Pull down to refresh, or publish products as a Telangana farmer — they sync live across Web &amp; Mobile.
            </Text>
            <Pressable onPress={loadProducts} style={styles.retryBtn}>
              <Text style={styles.retryText}>Refresh Marketplace</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const img =
            item.images?.find((i) => i.is_primary)?.public_url ??
            item.images?.[0]?.public_url ??
            FALLBACK_IMG;
          return (
            <View style={styles.card}>
              <Image source={{ uri: img }} style={styles.cardImg} resizeMode="cover" />
              <View style={styles.cardBody}>
                <Text style={styles.name}>
                  {language === 'te' && item.name_te ? item.name_te : item.name}
                </Text>
                <Text style={styles.meta}>
                  {item.farmer?.farm_name ?? 'Telangana Farmer'} •{' '}
                  {language === 'te' && item.district?.name_te
                    ? item.district.name_te
                    : item.district?.name ?? 'Telangana'}
                </Text>
                <View style={styles.row}>
                  <Text style={styles.price}>
                    {formatINR(item.price)} / {item.unit}
                  </Text>
                  <Text style={styles.stock}>
                    {item.available_quantity} {item.unit} left
                  </Text>
                </View>
                <Pressable onPress={() => handleAddToCart(item)} style={styles.addBtn}>
                  <Text style={styles.addBtnText}>{t.actions.addToCart}</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  headerWrap: { paddingHorizontal: 16, paddingTop: 14, gap: 10, paddingBottom: 10 },
  hero: { backgroundColor: RYTHU_THEME.colors.primaryDark, padding: 18, borderRadius: 20 },
  heroTitle: { color: '#FFF', fontSize: 19, fontWeight: '800' },
  heroSub: { color: '#DCFCE7', fontSize: 12, marginTop: 4 },
  search: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
  },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: RYTHU_THEME.colors.primary, borderColor: RYTHU_THEME.colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: '#1F2937' },
  chipTextActive: { color: '#FFF' },
  filterBanner: { backgroundColor: RYTHU_THEME.colors.primarySoft, padding: 10, borderRadius: 10 },
  filterBannerText: { color: RYTHU_THEME.colors.primaryDark, fontSize: 12, fontWeight: '700' },
  feedback: { backgroundColor: '#DCFCE7', color: '#14532D', padding: 10, borderRadius: 10, fontSize: 12, fontWeight: '700' },
  errorBanner: { backgroundColor: '#FEE2E2', color: '#DC2626', padding: 10, borderRadius: 10, fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  cardImg: { width: '100%', height: 155, backgroundColor: '#DCFCE7' },
  cardBody: { padding: 14 },
  name: { fontSize: 16, fontWeight: '800', color: RYTHU_THEME.colors.text },
  meta: { fontSize: 12, color: '#6B7280', marginTop: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  price: { fontSize: 17, fontWeight: '800', color: RYTHU_THEME.colors.primary },
  stock: { fontSize: 12, fontWeight: '600', color: '#16A34A' },
  addBtn: {
    marginTop: 12,
    backgroundColor: RYTHU_THEME.colors.primary,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  addBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  empty: { padding: 32, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  emptySub: { fontSize: 13, color: '#6B7280', textAlign: 'center' },
  retryBtn: { marginTop: 8, backgroundColor: RYTHU_THEME.colors.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  retryText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
