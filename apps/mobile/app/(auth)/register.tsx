import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RYTHU_THEME } from '@rythumarket/shared';
import { registerSchema } from '@rythumarket/validation';
import { mobileSupabase } from '@/lib/supabase';

const ROLES: { id: 'buyer' | 'farmer' | 'delivery_partner'; label: string; te: string }[] = [
  { id: 'buyer', label: 'Buyer', te: 'కొనుగోలుదారు' },
  { id: 'farmer', label: 'Farmer', te: 'రైతు' },
  { id: 'delivery_partner', label: 'Delivery', te: 'డెలివరీ' },
];

export default function MobileRegisterScreen() {
  const router = useRouter();
  const [role, setRole] = useState<'buyer' | 'farmer' | 'delivery_partner'>('buyer');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [farmName, setFarmName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setError(null);
    setSuccess(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone,
      password,
      role,
      preferredLanguage: 'en',
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your registration details.');
      return;
    }

    if (!mobileSupabase) {
      setError('Supabase environment variables are not configured in apps/mobile/.env.');
      return;
    }

    setLoading(true);
    const { error: signUpErr } = await mobileSupabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          role: parsed.data.role,
          preferred_language: 'en',
          farm_name: role === 'farmer' ? farmName || `${parsed.data.fullName} Farm` : undefined,
        },
      },
    });
    setLoading(false);

    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    setSuccess(
      'Account created! Please check your email inbox to confirm your email address, then sign in.'
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.title}>Create RythuMarket Account</Text>
          <Text style={styles.sub}>Select your role to register across Web &amp; Mobile</Text>

          <View style={styles.roleRow}>
            {ROLES.map((item) => {
              const active = role === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setRole(item.id)}
                  style={[styles.rolePill, active && styles.rolePillActive]}
                >
                  <Text style={[styles.roleLabel, active && styles.roleLabelActive]}>
                    {item.label}
                  </Text>
                  <Text style={styles.roleTe}>{item.te}</Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            placeholder="Full Name"
            placeholderTextColor="#6B7280"
            value={fullName}
            onChangeText={setFullName}
            style={styles.input}
          />
          <TextInput
            placeholder="10-digit Mobile Number"
            placeholderTextColor="#6B7280"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            style={styles.input}
          />
          {role === 'farmer' && (
            <TextInput
              placeholder="Farm Name (e.g., Sri Rama Organic Farm)"
              placeholderTextColor="#6B7280"
              value={farmName}
              onChangeText={setFarmName}
              style={styles.input}
            />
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
            placeholder="Password (min 8 chars, 1 uppercase, 1 number)"
            placeholderTextColor="#6B7280"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={styles.input}
          />

          {error && <Text style={styles.error}>{error}</Text>}
          {success && <Text style={styles.success}>{success}</Text>}

          <Pressable onPress={handleRegister} disabled={loading} style={styles.btn}>
            <Text style={styles.btnText}>
              {loading ? 'Creating account...' : `Register as ${role.replace('_', ' ')}`}
            </Text>
          </Pressable>

          <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.linkBtn}>
            <Text style={styles.linkText}>Already have an account? Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 24, padding: 22, gap: 12, elevation: 2 },
  title: { fontSize: 21, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  sub: { fontSize: 13, color: RYTHU_THEME.colors.textMuted },
  roleRow: { flexDirection: 'row', gap: 8 },
  rolePill: { flex: 1, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  rolePillActive: { borderColor: RYTHU_THEME.colors.primary, backgroundColor: RYTHU_THEME.colors.primarySoft },
  roleLabel: { fontSize: 12, fontWeight: '700', color: RYTHU_THEME.colors.text },
  roleLabelActive: { color: RYTHU_THEME.colors.primaryDark },
  roleTe: { fontSize: 10, color: '#6B7280', marginTop: 2 },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, padding: 13, fontSize: 14, color: '#1F2937', backgroundColor: '#FFFDF5' },
  error: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  success: { color: RYTHU_THEME.colors.primaryDark, backgroundColor: RYTHU_THEME.colors.primarySoft, padding: 10, borderRadius: 10, fontSize: 12, fontWeight: '600' },
  btn: { backgroundColor: RYTHU_THEME.colors.primary, paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  linkBtn: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: RYTHU_THEME.colors.primary, fontWeight: '600', fontSize: 13 },
});
