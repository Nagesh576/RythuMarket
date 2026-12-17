import { useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RYTHU_THEME } from '@rythumarket/shared';
import { mobileSupabase } from '@/lib/supabase';
import { useMobileApp } from '@/context/MobileAppContext';

export default function MobileLoginScreen() {
  const router = useRouter();
  const { refreshAuth, supabaseReady } = useMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    if (!mobileSupabase) {
      setError('Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
      return;
    }
    setLoading(true);
    const { error: authErr } = await mobileSupabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
      return;
    }
    await refreshAuth();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Sign in to RythuMarket</Text>
        <Text style={styles.sub}>One Supabase account across Web, Android &amp; iOS</Text>
        {!supabaseReady && (
          <Text style={styles.warn}>
            Set EXPO_PUBLIC_SUPABASE_URL &amp; EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in apps/mobile/.env
          </Text>
        )}
        <TextInput
          placeholder="Email address"
          placeholderTextColor="#6B7280"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#6B7280"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={styles.input}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <Pressable onPress={handleLogin} disabled={loading} style={styles.btn}>
          <Text style={styles.btnText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/(auth)/register')} style={styles.linkBtn}>
          <Text style={styles.linkText}>New to RythuMarket? Create an Account</Text>
        </Pressable>
        <Pressable onPress={() => router.replace('/(buyer)/home')} style={styles.linkBtn}>
          <Text style={styles.linkText}>Continue as Guest</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream, justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 24, padding: 24, gap: 14, elevation: 2 },
  title: { fontSize: 22, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  sub: { fontSize: 13, color: RYTHU_THEME.colors.textMuted },
  warn: { fontSize: 12, color: '#B45309', backgroundColor: '#FEF3C7', padding: 10, borderRadius: 10 },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, padding: 13, fontSize: 14, color: '#1F2937', backgroundColor: '#FFFDF5' },
  error: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  btn: { backgroundColor: RYTHU_THEME.colors.primary, paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  linkBtn: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: RYTHU_THEME.colors.primary, fontWeight: '600', fontSize: 13 },
});
