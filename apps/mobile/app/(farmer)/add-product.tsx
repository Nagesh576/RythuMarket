import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { Category, District, MeasurementUnit } from '@rythumarket/types';
import { RYTHU_THEME } from '@rythumarket/shared';
import { buildSecureUploadPath, STORAGE_BUCKETS } from '@rythumarket/database';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

const UNITS: MeasurementUnit[] = [
  'kg',
  'g',
  'quintal',
  'tonne',
  'litre',
  'dozen',
  'piece',
  'bag',
  'bundle',
];

export default function FarmerAddProductScreen() {
  const { user, language } = useMobileApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [name, setName] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState<MeasurementUnit>('kg');
  const [quantity, setQuantity] = useState('');
  const [minOrderQty, setMinOrderQty] = useState('1');
  const [mandalName, setMandalName] = useState('');
  const [villageName, setVillageName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    async function loadMeta() {
      if (!mobileSupabase) return;
      const [{ data: cats }, { data: dists }] = await Promise.all([
        mobileSupabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
        mobileSupabase.from('districts').select('*').eq('is_active', true).order('name'),
      ]);
      const catList = (cats ?? []) as Category[];
      const distList = (dists ?? []) as District[];
      setCategories(catList);
      setDistricts(distList);
      if (catList[0]) setSelectedCategoryId(catList[0].id);
      if (distList[0]) setSelectedDistrictId(distList[0].id);
    }
    loadMeta();
  }, []);

  const captureFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setStatus({ ok: false, msg: 'Camera permission is required to capture crop photos.' });
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.75 });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setStatus({ ok: false, msg: 'Gallery permission is required to select photos.' });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.75 });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
    }
  };

  const handlePublish = async () => {
    setStatus(null);
    if (!name.trim() || !price.trim() || !quantity.trim()) {
      setStatus({ ok: false, msg: 'Please enter product name, price, and available stock.' });
      return;
    }
    if (!mobileSupabase || !user) {
      setStatus({ ok: false, msg: 'Please sign in as a farmer to publish products.' });
      return;
    }
    if (!selectedCategoryId || !selectedDistrictId) {
      setStatus({ ok: false, msg: 'Please select a category and Telangana district.' });
      return;
    }

    setSubmitting(true);
    const { data: farmer } = await mobileSupabase
      .from('farmer_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!farmer) {
      setSubmitting(false);
      setStatus({ ok: false, msg: 'Farmer profile not found for this account.' });
      return;
    }

    const slug = `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const { data: created, error } = await mobileSupabase
      .from('products')
      .insert({
        farmer_id: farmer.id,
        category_id: selectedCategoryId,
        district_id: selectedDistrictId,
        name: name.trim(),
        name_te: nameTe.trim() || null,
        slug,
        description: description.trim() || 'Fresh Telangana farm produce',
        price: Number(price),
        unit,
        available_quantity: Number(quantity),
        min_order_quantity: Math.max(0.5, Number(minOrderQty) || 1),
        mandal_name: mandalName.trim() || null,
        village_name: villageName.trim() || null,
        delivery_available: true,
        pickup_available: true,
        status: 'active',
      })
      .select('id')
      .single();

    if (error || !created) {
      setSubmitting(false);
      setStatus({ ok: false, msg: error?.message ?? 'Failed to publish product.' });
      return;
    }

    if (imageUri) {
      try {
        const response = await fetch(imageUri);
        const blob = await response.blob();
        const path = buildSecureUploadPath(user.id, created.id, 'farm-photo.jpg');
        const { error: upErr } = await mobileSupabase.storage
          .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
          .upload(path, blob, { contentType: 'image/jpeg' });
        if (!upErr) {
          const { data: pub } = mobileSupabase.storage
            .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
            .getPublicUrl(path);
          await mobileSupabase.from('product_images').insert({
            product_id: created.id,
            storage_path: path,
            public_url: pub.publicUrl,
            is_primary: true,
          });
        }
      } catch {
        // Product is still published even if image upload fails
      }
    }

    setSubmitting(false);
    setName('');
    setNameTe('');
    setPrice('');
    setQuantity('');
    setMandalName('');
    setVillageName('');
    setDescription('');
    setImageUri(null);
    setStatus({
      ok: true,
      msg: 'Product published! It is now visible live on both the website and mobile app.',
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>
        {language === 'te' ? 'కొత్త ఉత్పత్తిని జోడించండి' : 'Add New Agricultural Product'}
      </Text>
      <Text style={styles.subtitle}>
        Publish directly from your farm — syncs instantly to Web &amp; Mobile
      </Text>

      <View style={styles.field}>
        <Text style={styles.label}>Product Name (English) *</Text>
        <TextInput
          placeholder="e.g., Fresh Country Tomatoes"
          placeholderTextColor="#6B7280"
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Product Name (తెలుగు — Optional)</Text>
        <TextInput
          placeholder="ఉదా: తాజా నాటు టమోటాలు"
          placeholderTextColor="#6B7280"
          value={nameTe}
          onChangeText={setNameTe}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Category *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {language === 'te' ? cat.name_te : cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Telangana District (33 Preloaded) *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {districts.map((dist) => {
            const active = selectedDistrictId === dist.id;
            return (
              <Pressable
                key={dist.id}
                onPress={() => setSelectedDistrictId(dist.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {language === 'te' ? dist.name_te : dist.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.row}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Mandal</Text>
          <TextInput
            placeholder="Mandal name"
            placeholderTextColor="#6B7280"
            value={mandalName}
            onChangeText={setMandalName}
            style={styles.input}
          />
        </View>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Village</Text>
          <TextInput
            placeholder="Village name"
            placeholderTextColor="#6B7280"
            value={villageName}
            onChangeText={setVillageName}
            style={styles.input}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Selling Price (₹) *</Text>
          <TextInput
            placeholder="e.g., 40"
            placeholderTextColor="#6B7280"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
            style={styles.input}
          />
        </View>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Available Stock *</Text>
          <TextInput
            placeholder="e.g., 100"
            placeholderTextColor="#6B7280"
            keyboardType="numeric"
            value={quantity}
            onChangeText={setQuantity}
            style={styles.input}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Measurement Unit *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {UNITS.map((u) => {
            const active = unit === u;
            return (
              <Pressable
                key={u}
                onPress={() => setUnit(u)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{u}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Minimum Order Quantity</Text>
        <TextInput
          placeholder="1"
          placeholderTextColor="#6B7280"
          keyboardType="numeric"
          value={minOrderQty}
          onChangeText={setMinOrderQty}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="Describe freshness, crop variety, harvest quality..."
          placeholderTextColor="#6B7280"
          multiline
          value={description}
          onChangeText={setDescription}
          style={[styles.input, { minHeight: 84, textAlignVertical: 'top' }]}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Product Photo</Text>
        <View style={styles.row}>
          <Pressable onPress={captureFromCamera} style={[styles.camBtn, { flex: 1 }]}>
            <Text style={styles.camText}>Camera</Text>
          </Pressable>
          <Pressable onPress={pickFromGallery} style={[styles.camBtn, { flex: 1 }]}>
            <Text style={styles.camText}>Gallery</Text>
          </Pressable>
        </View>
        {imageUri && (
          <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
        )}
      </View>

      {status && (
        <Text style={[styles.status, !status.ok && styles.statusErr]}>{status.msg}</Text>
      )}

      <Pressable
        onPress={handlePublish}
        disabled={submitting}
        style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.submitText}>Publish Product to RythuMarket</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  subtitle: { fontSize: 12, color: '#6B7280', marginTop: -8 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: '#1F2937' },
  row: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    color: '#1F2937',
  },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipActive: {
    backgroundColor: RYTHU_THEME.colors.primary,
    borderColor: RYTHU_THEME.colors.primary,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#1F2937' },
  chipTextActive: { color: '#FFFFFF' },
  camBtn: {
    backgroundColor: RYTHU_THEME.colors.primarySoft,
    padding: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  camText: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '700', fontSize: 13 },
  preview: { width: '100%', height: 180, borderRadius: 14, marginTop: 8 },
  status: {
    fontSize: 13,
    fontWeight: '600',
    color: RYTHU_THEME.colors.primaryDark,
    backgroundColor: RYTHU_THEME.colors.primarySoft,
    padding: 12,
    borderRadius: 12,
  },
  statusErr: { color: '#DC2626', backgroundColor: '#FEE2E2' },
  submitBtn: {
    backgroundColor: RYTHU_THEME.colors.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
