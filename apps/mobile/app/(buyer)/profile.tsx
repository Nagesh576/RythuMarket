import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RYTHU_THEME } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerProfileScreen() {
  const router = useRouter();
  const { user, profile, language, setLanguage, signOut, t } = useMobileApp();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{profile?.full_name || 'Guest User'}</Text>
        <Text style={styles.email}>{profile?.email || 'Sign in to sync orders across devices'}</Text>
      </View>

      <Pressable
        onPress={() => setLanguage(language === 'en' ? 'te' : 'en')}
        style={styles.actionBtn}
      >
        <Text style={styles.actionText}>
          Language: {language === 'en' ? 'Switch to తెలుగు' : 'Switch to English'}
        </Text>
      </Pressable>

      {user ? (
        <Pressable
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/login');
          }}
          style={styles.logoutBtn}
        >
          <Text style={styles.logoutText}>{t.nav.logout}</Text>
        </Pressable>
      ) : (
        <>
          <Pressable
            onPress={() => router.push('/(auth)/login')}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryText}>{t.nav.login}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(auth)/register')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryText}>{t.nav.register}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream, padding: 16, gap: 12 },
  card: { backgroundColor: '#FFF', padding: 20, borderRadius: 18, borderWidth: 1, borderColor: '#E5E7EB' },
  name: { fontSize: 18, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  email: { fontSize: 13, color: '#6B7280', marginTop: 4 },
  actionBtn: { backgroundColor: RYTHU_THEME.colors.primarySoft, padding: 16, borderRadius: 14, alignItems: 'center' },
  actionText: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '700' },
  primaryBtn: { backgroundColor: RYTHU_THEME.colors.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  secondaryBtn: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: RYTHU_THEME.colors.primary, padding: 16, borderRadius: 14, alignItems: 'center' },
  secondaryText: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '700', fontSize: 15 },
  logoutBtn: { backgroundColor: '#FEE2E2', padding: 16, borderRadius: 14, alignItems: 'center' },
  logoutText: { color: '#DC2626', fontWeight: '700' },
});
