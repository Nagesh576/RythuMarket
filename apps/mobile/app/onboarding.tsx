import { useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RYTHU_THEME } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

const SLIDES = [
  {
    title: 'Fresh From Telangana Farms',
    titleTe: 'తెలంగాణ పొలాల నుండి తాజాగా',
    desc: 'Buy vegetables, fruits, rice, millets, and spices directly from farmers across all 33 Telangana districts.',
  },
  {
    title: 'Zero Middlemen. Fair Prices.',
    titleTe: 'దళారులు లేరు. న్యాయమైన ధరలు.',
    desc: 'Farmers set their own selling prices and receive orders directly in real time on mobile and web.',
  },
  {
    title: 'Telugu & English Experience',
    titleTe: 'తెలుగు మరియు ఇంగ్లీష్‌లో సులభంగా',
    desc: 'Simple, fast interface built for farmers, households, hotels, supermarkets, and delivery partners.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { language, setLanguage } = useMobileApp();
  const [step, setStep] = useState(0);

  const current = SLIDES[step];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>RythuMarket</Text>
        <Pressable
          onPress={() => setLanguage(language === 'en' ? 'te' : 'en')}
          style={styles.langPill}
        >
          <Text style={styles.langText}>{language === 'en' ? 'తెలుగు' : 'English'}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.badge}>TELANGANA • 33 DISTRICTS</Text>
        <Text style={styles.title}>
          {language === 'te' ? current.titleTe : current.title}
        </Text>
        <Text style={styles.desc}>{current.desc}</Text>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === step ? styles.dotActive : styles.dotInactive]}
            />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryText}>Sign In</Text>
        </Pressable>
        <Pressable
          onPress={() => router.replace('/(auth)/register')}
          style={styles.registerBtn}
        >
          <Text style={styles.registerText}>Create New Account</Text>
        </Pressable>
        <View style={styles.bottomRow}>
          {step < SLIDES.length - 1 && (
            <Pressable onPress={() => setStep((s) => s + 1)} style={styles.secondaryBtn}>
              <Text style={styles.secondaryText}>Next Slide →</Text>
            </Pressable>
          )}
          <Pressable onPress={() => router.replace('/(buyer)/home')} style={styles.secondaryBtn}>
            <Text style={styles.secondaryText}>Browse as Guest</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.primaryDark, padding: 24, justifyContent: 'space-between' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  langPill: { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  langText: { color: '#DCFCE7', fontWeight: '700', fontSize: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 28 },
  badge: { color: RYTHU_THEME.colors.primary, fontWeight: '700', fontSize: 11, letterSpacing: 1 },
  title: { marginTop: 10, fontSize: 26, fontWeight: '800', color: RYTHU_THEME.colors.text },
  desc: { marginTop: 12, fontSize: 15, lineHeight: 22, color: RYTHU_THEME.colors.textMuted },
  dots: { flexDirection: 'row', gap: 8, marginTop: 24 },
  dot: { height: 8, borderRadius: 999 },
  dotActive: { width: 28, backgroundColor: RYTHU_THEME.colors.primary },
  dotInactive: { width: 8, backgroundColor: '#D1D5DB' },
  footer: { gap: 12 },
  primaryBtn: { backgroundColor: RYTHU_THEME.colors.harvest, paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  primaryText: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '800', fontSize: 16 },
  registerBtn: { backgroundColor: '#FFFFFF', paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  registerText: { color: RYTHU_THEME.colors.primaryDark, fontWeight: '800', fontSize: 15 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-around' },
  secondaryBtn: { paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  secondaryText: { color: '#DCFCE7', fontWeight: '600', fontSize: 14 },
});
