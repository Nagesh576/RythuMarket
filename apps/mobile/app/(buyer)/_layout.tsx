import { Tabs } from 'expo-router';
import { Compass, Home, Package, ShoppingCart, User } from 'lucide-react-native';
import { RYTHU_THEME } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

export default function BuyerTabLayout() {
  const { t } = useMobileApp();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: RYTHU_THEME.colors.primary,
        tabBarInactiveTintColor: '#6B7280',
        headerStyle: { backgroundColor: RYTHU_THEME.colors.primary },
        headerTintColor: '#FFFFFF',
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t.nav.home,
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: t.nav.exploreDistricts,
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t.nav.cart,
          tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t.nav.orders,
          tabBarIcon: ({ color, size }) => <Package color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.nav.profile,
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
