import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MobileAppProvider } from '@/context/MobileAppContext';

export default function RootLayout() {
  return (
    <MobileAppProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </MobileAppProvider>
  );
}
