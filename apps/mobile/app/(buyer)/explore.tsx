import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { findNearestDistrict, RYTHU_THEME, TELANGANA_DISTRICTS } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerExploreDistrictsScreen() {
  const router = useRouter();
  const { language } = useMobileApp();
  const [query, setQuery] = useState('');
  const [nearestName, setNearestName] = useState<string | null>(null);

  const filtered = TELANGANA_DISTRICTS.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.name_te.includes(query)
  );

  const detectDistrict = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const loc = await Location.getCurrentPositionAsync({});
    const nearest = findNearestDistrict(loc.coords.latitude, loc.coords.longitude);
    setNearestName(`${nearest.name} (${nearest.name_te})`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TextInput
          placeholder="Search all 33 Telangana districts..."
          placeholderTextColor="#6B7280"
          value={query}
          onChangeText={setQuery}
          style={styles.search}
        />
        <Pressable onPress={detectDistrict} style={styles.gpsBtn}>
          <Text style={styles.gpsText}>Detect My District (GPS)</Text>
        </Pressable>
        {nearestName && <Text style={styles.detected}>Nearest: {nearestName}</Text>}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(d) => d.slug}
        numColumns={2}
        contentContainerStyle={{ padding: 12 }}
        columnWrapperStyle={{ gap: 10 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/(buyer)/home', params: { district: item.slug } })}
            style={styles.distCard}
          >
            <Text style={styles.code}>{item.code}</Text>
            <Text style={styles.distName}>
              {language === 'te' ? item.name_te : item.name}
            </Text>
            <Text style={styles.distSub}>
              {language === 'te' ? item.name : item.name_te}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  header: { padding: 16, gap: 10 },
  search: { backgroundColor: '#FFF', borderRadius: 12, padding: 12, color: '#1F2937', borderWidth: 1, borderColor: '#D1D5DB' },
  gpsBtn: { backgroundColor: RYTHU_THEME.colors.primary, padding: 12, borderRadius: 12, alignItems: 'center' },
  gpsText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  detected: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '700', fontSize: 13 },
  distCard: { flex: 1, backgroundColor: '#FFF', padding: 14, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  code: { fontSize: 10, fontWeight: '700', color: RYTHU_THEME.colors.primary },
  distName: { fontSize: 14, fontWeight: '700', marginTop: 4, color: RYTHU_THEME.colors.text },
  distSub: { fontSize: 11, color: '#6B7280', marginTop: 2 },
});
