import { StyleSheet, Text, View } from 'react-native';
import { RYTHU_THEME } from '@rythumarket/shared';

export default function DeliveryEarningsMobileScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Delivery Earnings</Text>
      <Text style={styles.sub}>Completed delivery payouts and settlement records appear here once deliveries are fulfilled.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: RYTHU_THEME.colors.cream, padding: 20 },
  title: { fontSize: 20, fontWeight: '800', color: RYTHU_THEME.colors.primaryDark },
  sub: { marginTop: 8, fontSize: 14, color: '#6B7280' },
});
