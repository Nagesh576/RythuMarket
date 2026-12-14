import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { RYTHU_THEME } from '@rythumarket/shared';
import { buildSecureUploadPath, STORAGE_BUCKETS } from '@rythumarket/database';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function FarmerAddProductScreen() {
  const { user } = useMobileApp();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [defaultCatId, setDefaultCatId] = useState<string | null>(null);
  const [defaultDistId, setDefaultDistId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    async function loadDefaults() {
      if (!mobileSupabase) return;
      const [{ data: c }, { data: d }] = await Promise.all([
        mobileSupabase.from('categories').select('id').limit(1).maybeSingle(),
        mobileSupabase.from('districts').select('id').limit(1).maybeSingle(),
      ]);
      if (c?.id) setDefaultCatId(c.id);
      if (d?.id) setDefaultDistId(d.id);
    }
    loadDefaults();
  }, []);

  const captureFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({ quality: 0.75 });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
    }
  };

  const handlePublish = async () => {
    setStatus(null);
    if (!mobileSupabase || !user || !defaultCatId || !defaultDistId) {
      setStatus('Sign in with Supabase configured to publish products.');
      return;
    }

    const { data: farmer } = await mobileSupabase
      .from('farmer_profiles')
      .select('id, district_id')
      .eq('user_id', user.id)
      .single();

    if (!farmer) {
      setStatus('Farmer profile not found.');
      return;
    }

    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const { data: created, error } = await mobileSupabase
      .from('products')
      .insert({
        farmer_id: farmer.id,
        category_id: defaultCatId,
        district_id: farmer.district_id ?? defaultDistId,
        name,
        slug,
        description: description || 'Fresh Telangana farm produce',
        price: Number(price),
        unit: 'kg',
        available_quantity: Number(quantity),
        min_order_quantity: 1,
        status: 'active',
      })
      .select('id')
      .single();

    if (error || !created) {
      setStatus(error?.message ?? 'Failed to publish product.');
      return;
    }

    if (imageUri) {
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
    }

    setName('');
    setPrice('');
    setQuantity('');
    setDescription('');
    setImageUri(null);
    setStatus('Product published! Now visible live on both Web & Mobile.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={styles.title}>Publish Harvest to RythuMarket</Text>
      <TextInput placeholder="Product Name (e.g. Fresh Tomatoes)" value={name} onChangeText={setName} style={styles.input} />
      <TextInput placeholder="Price per kg (₹)" keyboardType="numeric" value={price} onChangeText={setPrice} style={styles.input} />
      <TextInput placeholder="Available Quantity (kg)" keyboardType="numeric" value={quantity} onChangeText={setQuantity} style={styles.input} />
      <TextInput placeholder="Description" multiline value={description} onChangeText={setDescription} style={[styles.input, { minHeight: 80 }]} />
      <Pressable onPress={captureFromCamera} style={styles.camBtn}>
        <Text style={styles.camText}>
          {imageUri ? 'Photo Captured ✓' : 'Capture Crop Photo with Camera'}
        </Text>
      </Pressable>
      {status && <Text style={styles.status}>{status}</Text>}
      <Pressable onPress={handlePublish} style={styles.submitBtn}>
        <Text style={styles.submitText}>Publish Product</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  title: { fontSize: 18, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  input: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, padding: 13 },
  camBtn: { backgroundColor: RYTHU_THEME.colors.primarySoft, padding: 14, borderRadius: 12, alignItems: 'center' },
  camText: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '600', color: RYTHU_THEME.colors.primary },
  submitBtn: { backgroundColor: RYTHU_THEME.colors.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  submitText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
