import { StyleSheet, Text, View } from 'react-native';
import { RYTHU_THEME } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerCartScreen() {
  const { t } = useMobileApp();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t.nav.cart}</Text>
      <Text style={styles.sub}>{t.emptyStates.emptyCart}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  sub: { marginTop: 8, fontSize: 14, color: '#6B7280', textAlign: 'center' },
});
