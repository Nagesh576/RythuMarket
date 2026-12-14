import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { RYTHU_THEME } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

export default function IndexGate() {
  const { user, roles, loading } = useMobileApp();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: RYTHU_THEME.colors.cream,
        }}
      >
        <ActivityIndicator size="large" color={RYTHU_THEME.colors.primary} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/onboarding" />;
  }

  if (roles.includes('farmer')) {
    return <Redirect href="/(farmer)/dashboard" />;
  }
  if (roles.includes('delivery_partner')) {
    return <Redirect href="/(delivery)/dashboard" />;
  }
  return <Redirect href="/(buyer)/home" />;
}
